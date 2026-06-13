# Search, Filter & Results Behavior Specification

> **Purpose**  
> A single source of truth for how OONI Explorer fetches, filters, and displays results across every page that shows measurement data. Use this when modifying existing pages or building new ones so the behavior stays consistent.

---

## Table of Contents

1. [Data-Fetching Patterns Overview](#1-data-fetching-patterns-overview)
2. [Page-by-Page Behavior](#2-page-by-page-behavior)
3. [Trigger Matrix — What Causes a Re-fetch](#3-trigger-matrix--what-causes-a-re-fetch)
4. [Filter & Query State Preservation](#4-filter--query-state-preservation)
5. [Loading, Error & Empty States](#5-loading-error--empty-states)
6. [Terminology Alignment](#6-terminology-alignment)
7. [Known Inconsistencies & Issues](#7-known-inconsistencies--issues)

---

## 1. Data-Fetching Patterns Overview

The application uses three distinct data-fetching patterns. Understanding which pattern a page follows is the key to predicting when data refreshes.

| Pattern | Mechanism | Pages |
|---|---|---|
| **Server-side rendering (SSR)** | `getServerSideProps` / `getStaticProps` — data fetched at request time on the server, then hydrated on the client. Subsequent client-side changes may trigger additional SWR fetches. | Country overview, Findings list, Country list (ISR), Domain metadata, Network metadata |
| **Client-side SWR (stale-while-revalidate)** | `useSWR` keyed on URL query params or explicit arguments. Re-fetches automatically when the key changes. All instances use `revalidateOnFocus: false`. | Search results, Charts (MAT aggregation), Recent measurements, Calendar data, Third-party outage data |
| **Client-side filter only (no re-fetch)** | All data is loaded up-front (via SWR or SSR), then search/sort/filter runs in `useMemo` on the client. Changing filters never triggers a network request. | Domains list, Networks list, Countries list, Findings list |

### SWR Global Options (shared across all pages)

```js
{
  revalidateOnFocus: false,      // Never re-fetch on window focus
  dedupingInterval: 10 * 60 * 1000  // 10-minute dedup window (charts & recent measurements only)
}
```

Search page does **not** set `dedupingInterval`, so identical queries within a short window are not deduplicated there.

---

## 2. Page-by-Page Behavior

### 2.1 Search Page (`/search`)

| Aspect | Behavior |
|---|---|
| **Source file** | `pages/search.js`, `components/search/FilterSidebar.js` |
| **API endpoint** | `GET {OONI_API}/api/v1/measurements` |
| **Fetcher** | `measurementsFetcher` (custom, uses `axios`, returns `results` + `next_url`) |
| **SWR key** | The full `router.query` object — **any** query param change triggers re-fetch |
| **Default params** | `since` = 30 days ago (UTC), `until` = tomorrow (UTC), `failure=false` |
| **Pagination** | "Load More" button — accumulates results by concatenating next-page results. Does **not** use SWR for subsequent pages. |
| **Filter → URL mapping** | `queryToFilterMap` in `FilterSidebar.js`: every filter writes to URL query params via `router.push`. The SWR key is the URL query, so pushing new params triggers re-fetch. |
| **Re-fetch trigger** | Clicking **"Filter Results"** button (form submit). Filters are **not** applied on every keystroke — only on explicit submit. |
| **Result reset** | When query key changes (JSON-serialized comparison), accumulated results are cleared and `nextURL` is reset before new data arrives. |
| **Failure filter logic** | `failure=false` (hide failed, the default) → API gets `failure=false`. `failure=true` (show all including failed) → API gets `failure=null` (no filter). The `failure=true` query param value is intentionally **not** forwarded to the API. |

#### Conditional Filter Visibility

Some filters are hidden/shown based on the selected `test_name`:

| Filter | Visible when `test_name` is |
|---|---|
| Domain / Input URL | `web_connectivity`, `http_requests`, `dns_consistency`, `tcp_connect`, or `Any (XX)` |
| Status: Anomalies | `web_connectivity`, `telegram`, `facebook_messenger`, `whatsapp`, `signal`, `http_header_field_manipulation`, `http_invalid_request_line`, `psiphon`, `tor`, `torsf`, or `Any (XX)` |
| Status: Confirmed | `web_connectivity` or `Any (XX)` |
| Category code | Only when `test_name` = `web_connectivity` or `Any (XX)` (shares condition with `showConfirmedFilter`) |

When a filter is hidden, its value is cleared:
- Hiding Domain clears `domainFilter` and `inputFilter`
- Switching to a test without anomaly support resets `onlyFilter` to `"all"`
- Switching to a test without confirmed support resets `onlyFilter` from `"confirmed"` to `"all"`

---

### 2.2 Country Dashboard (`/country/[countryCode]`)

| Aspect | Behavior |
|---|---|
| **Source file** | `pages/country/[countryCode].js` |
| **Server-side data** | `getCountryOverviewData(countryCode)` + `getReports(tag)` via `Promise.allSettled` — overview stats and research articles are SSR. |
| **Client-side sections** | Findings (via `useFindings` hook → SWR), Charts (via `Chart` component → SWR + `MATFetcher`), Calendar (SWR), Outages (SWR via `ThirdPartyDataChart`), Recent Measurements (SWR). |
| **Date range form** | `components/as/Form.js` — date-only form (`since` + `until`). Changes push to URL query, which triggers chart re-fetches. |
| **Default date range** | `since` = 1 month ago, `until` = tomorrow. |
| **Re-fetch trigger** | Changing `since`/`until` via the form → URL update → charts and outages re-fetch. Findings and overview do **not** re-fetch (they are not date-filtered). |
| **Findings** | Fetched via `useFindings({ params: { country_code: countryCode } })` — SWR, **not** date-filtered. |
| **Reports** | SSR only, no client-side refresh. |
| **Recent Measurements** | `RecentMeasurements` with `query={{ probe_cc: countryCode }}` — fetches latest 5 measurements. Lazy-loaded via intersection observer (`triggerOnce`). |

---

### 2.3 Domain Dashboard (`/domain/[domain]`)

| Aspect | Behavior |
|---|---|
| **Source file** | `pages/domain/[domain].js` |
| **Server-side data** | `GET /api/_/domain_metadata` → `canonicalDomain` + `categoryCode`. The actual measurement data is all client-side. |
| **Chart** | `ChartContainer` builds query from URL params (`since`, `until`, `probe_cc`, `domain`) → `Chart` component → `MATFetcher`. Re-fetches when URL params change. |
| **Date/Country form** | `components/domain/Form.js` — date range + country filter. Changes push to URL, triggering chart re-fetch. Auto-submits on value change (no submit button). |
| **Default date range** | `since` = 1 month ago, `until` = tomorrow. |
| **BlockingCountries** | Derived from chart data (`setState` callback). Shows countries with `confirmed_count > 0`. Empty state: "no countries are currently blocking {domain}". |
| **Recent Measurements** | ⚠️ **Two separate fetches** — (1) a direct `useSWR` call in `DomainDashboard` for gating visibility, and (2) the `RecentMeasurements` component itself. Both fetch the same endpoint with `{ limit: 5, failure: false, order: 'desc', domain }`. |

---

### 2.4 Network Dashboard (`/as/[probe_asn]`)

| Aspect | Behavior |
|---|---|
| **Source file** | `pages/as/[probe_asn].js` |
| **Server-side data** | Country list + network name via `getServerSideProps`. |
| **Calendar** | SWR fetch of `/api/v1/aggregation` with 12-year range. Uses `fetcherWithPreprocessing`. |
| **Charts** | Three `Chart` components (websites, messaging, circumvention). Query built from URL params: `probe_asn`, `since`, `until`, optional `probe_cc`. |
| **Date form** | `components/domain/Form.js` (shared with domain page) — includes country filter. Auto-submits on change. |
| **Outages** | Only shown when `since` and `until` are present in URL query. |
| **Recent Measurements** | `RecentMeasurements` with `query={{ probe_asn }}` — shows latest 5. |
| **Empty state** | When `calendarData.length === 0` → `CallToActionBox` ("Let's collect more data!" + install OONI Probe CTA). |
| **Loading state** | Full-page `Loader` skeleton shown when `calendarData === undefined`. |

---

### 2.5 Domains List (`/domains`)

| Aspect | Behavior |
|---|---|
| **Source file** | `pages/domains.js` |
| **API endpoint** | `GET {USER_FEEDBACK_API}/api/_/domains` via `simpleFetcher` |
| **Data fetching** | Single SWR call loads **all** domains at once. |
| **Filtering** | Client-side only via `useFilterWithSort` hook: text search (debounced 200ms) + category dropdown. **No re-fetch.** |
| **Sorting** | Client-side: domain name, measurement count, or category name (asc/desc). |
| **Empty state (loading)** | `GridLoader` skeleton shown when `displayData.length === 0` (before SWR data arrives). |
| **Empty state (no match)** | Error text on the search input: `"No domains found"`. No separate empty-state UI. |

---

### 2.6 Networks List (`/networks`)

| Aspect | Behavior |
|---|---|
| **Source file** | `pages/networks.js` |
| **API endpoint** | `GET {USER_FEEDBACK_API}/api/_/networks` via `simpleFetcher` |
| **Data fetching** | Single SWR call loads **all** networks. |
| **Filtering** | Client-side only via `useFilterWithSort`: text search (debounced 200ms) matches ASN number or org name. **No re-fetch.** |
| **Sorting** | Client-side: ASN or measurement count (asc/desc). |
| **Empty state (loading)** | `GridLoader` skeleton. |
| **Empty state (no match)** | Error text on the search input: `"No networks found"`. |

---

### 2.7 Countries List (`/countries`)

| Aspect | Behavior |
|---|---|
| **Source file** | `pages/countries.js` |
| **Data source** | `getStaticProps` → `GET /api/_/countries`, ISR with 12-hour revalidation. |
| **Filtering** | Client-side only: text search (debounced 200ms) matches country name. **No re-fetch.** |
| **Empty state** | `NoCountriesFound` component: `"No countries found with {searchTerm}"`. |

---

### 2.8 Findings List (`/findings`)

| Aspect | Behavior |
|---|---|
| **Source file** | `pages/findings/index.js` |
| **Data source** | `getServerSideProps` → `getFindings()` → all incidents. SSR. |
| **Filtering** | Client-side via `useFilterWithSort` + `getSortedAndFilteredFindings`: text search (debounced 200ms) + theme dropdown. **No re-fetch.** |
| **Sorting** | Client-side: start date or end date (asc/desc). Default: `end_desc`. |
| **URL param** | `?theme=` query param seeds the initial theme filter value. |
| **Empty state (no match)** | Error text on the search input: `"No findings found"`. Additionally, if `sortedAndFilteredData` is empty, the results grid is not rendered at all (no explicit "empty" message below the filters). |

---

### 2.9 Recent Measurements Widget (`RecentMeasurements`)

Used on: Country, Domain, Network dashboards.

| Aspect | Behavior |
|---|---|
| **Source file** | `components/RecentMeasurements.js` |
| **API endpoint** | `GET {USER_FEEDBACK_API}/api/v1/measurements` with `limit: 5, failure: false, order: desc` + page-specific query |
| **Lazy loading** | `react-intersection-observer` with `triggerOnce: true` — fetch only starts when the widget scrolls into view. |
| **Loading state** | `ChartSpinLoader` (340px height) shown both before intersection and while SWR is fetching. |
| **Error handling** | ⚠️ `error` from SWR is captured but **never rendered** — errors are silently swallowed. |
| **Link to search** | "Search Results" button links to `/search?{query}` — carries the same filter context. |

---

### 2.10 Charts (`Chart` component)

Used on: Country (websites/apps), Domain, Network dashboards.

| Aspect | Behavior |
|---|---|
| **Source file** | `components/Chart.js` |
| **API endpoint** | `GET {USER_FEEDBACK_API}/api/v1/aggregation` via `MATFetcher` |
| **SWR key** | Serialized `URLSearchParams` string from `queryParams` — re-fetches whenever any query param changes. |
| **Loading state** | Handled by `GridChart` internally (not explicitly managed by `Chart`). |
| **Error state** | Renders a collapsible `<details>` box with `error.message` + JSON-stringified error object. Always visible at the bottom of the chart area. |
| **Download links** | JSON and CSV download URLs constructed from the same query params. |

---

### 2.11 Third-Party Outage Charts (`ThirdPartyDataChart`)

Used on: Country and Network dashboards (outages section).

| Aspect | Behavior |
|---|---|
| **Source file** | `components/ThirdPartyDataChart.js` |
| **API endpoints** | Next.js API routes: `/api/cloudflare` + `/api/ioda` (proxied). |
| **Lazy loading** | `react-intersection-observer` with `triggerOnce: true`. |
| **Fetch strategy** | `Promise.allSettled` — partial failures are handled gracefully; if one source fails, the other still renders. |
| **Loading state** | `ChartSpinLoader` (480px height). |
| **Error state** | Hard-coded string: `"Unable to retrieve the data"`. Shown only if the overall promise rejects (individual source failures just result in that source being omitted from the chart). |
| **Trigger** | Re-fetches when `since` or `until` changes. |

---

## 3. Trigger Matrix — What Causes a Re-fetch

| Page | Action | Re-fetches? | What changes |
|---|---|---|---|
| **Search** | Click "Filter Results" | ✅ Yes | URL query → SWR key changes → full re-fetch (results reset) |
| **Search** | Click "Load More" | Partial — uses `nextURL` directly via `axios.get`, bypasses SWR | Appends next page to existing results |
| **Search** | Navigate to `/search` with different query params | ✅ Yes | Same as above |
| **Search** | Switch test_name (hiding some filters) | ❌ No (until "Filter Results" clicked) | Only form state changes; URL is not updated |
| **Country** | Change date range in form | ✅ Yes (charts + outages only) | URL query → Chart SWR key + ThirdPartyDataChart effect re-run |
| **Country** | Page first load | ✅ Yes (client-side sections) | Findings, Calendar, Charts all fetch on mount |
| **Domain** | Change date/country in form | ✅ Yes (chart only) | URL query → ChartContainer rebuilds queryParams |
| **Domain** | Page first load | ✅ Yes | Chart + Recent Measurements + domain metadata (SSR) |
| **Network** | Change date/country in form | ✅ Yes (charts + outages) | URL query → ChartsContainer + conditional outages section |
| **Network** | Page first load | ✅ Yes | Calendar + (after scroll) Recent Measurements |
| **Domains** | Type in search box | ❌ No | Client-side filter only (debounced 200ms) |
| **Domains** | Change category dropdown | ❌ No | Client-side filter only |
| **Domains** | Change sort dropdown | ❌ No | Client-side sort only |
| **Networks** | Type in search box | ❌ No | Client-side filter only |
| **Networks** | Change sort dropdown | ❌ No | Client-side sort only |
| **Countries** | Type in search box | ❌ No | Client-side filter only |
| **Findings** | Type in search box | ❌ No | Client-side filter only |
| **Findings** | Change theme dropdown | ❌ No | Client-side filter only |
| **Findings** | Add `?theme=` to URL | Partial — seeds initial filter value, but does not re-fetch | Data is already SSR |

---

## 4. Filter & Query State Preservation

### 4.1 Search Page

- **Source of truth**: URL query parameters.
- **Persistence**: Filters survive page reload and share via URL.
- **Reset behavior**: Only the "Filter Results" button writes to URL. Changing form fields alone does not update the URL.
- **Cross-navigation**: Clicking "Search Results" from Recent Measurements on a dashboard pre-fills the search page with relevant filters (e.g., `probe_cc=IT`).

### 4.2 Dashboard Pages (Country / Domain / Network)

- **Source of truth**: URL query parameters (`since`, `until`, optionally `probe_cc`).
- **Persistence**: Date range survives reload.
- **Default values**: If URL has no valid `since`/`until`, the form initializes with defaults (1 month ago → tomorrow) and pushes them to the URL on mount.
- **Form auto-submit**: The `domain/Form.js` component auto-submits when watched values change (no button needed). The `as/Form.js` component used in the Country page also auto-submits.

### 4.3 Listing Pages (Domains / Networks / Countries / Findings)

- **Source of truth**: React component state only (`useState`).
- **Persistence**: ❌ **Not persisted**. Reloading or navigating away loses all filter/sort state.
- **Exception**: Findings page reads `?theme=` from URL to seed the initial category filter, but subsequent filter changes are not reflected in the URL.

---

## 5. Loading, Error & Empty States

### 5.1 Loading States

| Page | Loader Component | Visual | When Shown |
|---|---|---|---|
| Search | `Loader` (react-content-loader skeleton) | 6 skeleton rows | `isLoading === true` from SWR |
| Country (charts) | `ChartSpinLoader` | Spinning loader in gray box | SWR `data === undefined` |
| Country (findings) | `ChartSpinLoader` (via `FindingsSection`) | Spinning loader | `isLoading === true` |
| Domain (chart) | `ChartSpinLoader` (inside `GridChart`) | Spinning loader | SWR fetching |
| Network (full page) | `Loader` (full-page skeleton) | Multiple skeleton blocks | `calendarData === undefined` |
| Network (chart) | `ChartSpinLoader` (inside `GridChart`) | Spinning loader | SWR fetching |
| Domains / Networks | `GridLoader` | Grid skeleton cards | `displayData.length === 0` (before SWR returns) |
| Countries | No loader | N/A | Data is SSR/ISR |
| Findings | No loader | N/A | Data is SSR |
| Recent Measurements | `ChartSpinLoader` (340px) | Spinning loader | Before intersection observer triggers + SWR fetching |
| Third-Party Outages | `ChartSpinLoader` (480px) | Spinning loader | Before intersection observer triggers + while fetching |

### 5.2 Error States

| Page | Error UI | Content |
|---|---|---|
| Search | `ErrorBox` | Markdown message (`Search.Error.Message`) + serialized error details (name, message, status, params, stack trace) |
| Country (overview) | `ErrorPage` (501) | Raw error message string from `getServerSideProps` |
| Country (findings) | None visible | `useFindings` captures `error` but `FindingsSection` only receives `isLoading` — errors are **not surfaced** |
| Domain (chart) | Collapsible `<details>` | `error.message` + JSON-stringified error |
| Domain (recent measurements) | None | Error captured but never rendered |
| Network (calendar) | None | `calendarDataError` is captured but **never used** in the render |
| Network (recent measurements) | None | Error captured but never rendered |
| Domains | None | `error` from SWR is captured but **never rendered** |
| Networks | None | `error` from SWR is captured but **never rendered** |
| Countries | None | Build-time error would fail the build |
| Findings | None | SSR error → empty array fallback, `Cache-Control: no-store` |
| Third-Party Outages | Plain text | `"Unable to retrieve the data"` (hard-coded, not i18n) |

### 5.3 Empty States

| Page | Condition | UI | i18n Key |
|---|---|---|---|
| Search | `!error && !isLoading && results.length === 0` | Heading + description | `Search.Results.Empty.Heading` / `Search.Results.Empty.Description` |
| Country (findings) | `findings.length === 0 && !isLoading` | Plain text | Hard-coded: `"No findings available"` (not i18n) |
| Country (reports) | `reports.length === 0` | Plain text | `Country.Overview.FeaturedResearch.None` |
| Domain (blocking countries) | `blockedCountries.length === 0` | Plain text | `Domain.CountriesBlocking.NoCountries` |
| Domain (recent measurements) | `!recentMeasurements?.length` | Component not rendered at all | N/A |
| Network (calendar) | `calendarData.length === 0` | `CallToActionBox` with CTA | `Network.NoData.Title` / `Network.NoData.Text` |
| Domains | `searchValue && sortedAndFilteredData.length === 0` | Error text on input | `Domains.SearchError` → `"No domains found"` |
| Networks | `searchValue && !sortedAndFilteredData.length` | Error text on input | `Networks.SearchError` → `"No networks found"` |
| Countries | `filteredCountries.length === 0` | Dedicated component | `Countries.Search.NoCountriesFound` |
| Findings | `searchValue && sortedAndFilteredData.length === 0` | Error text on input | `Findings.Index.SearchError` → `"No findings found"` |
| Findings | `!sortedAndFilteredData.length` (no search active) | Grid not rendered, no message | N/A — silent empty state |

---

## 6. Terminology Alignment

The following terms are used inconsistently across pages. This table proposes a unified vocabulary.

| Concept | Current variations | Proposed unified term |
|---|---|---|
| The act of narrowing results | "Filter Results" (search button), "Search" (listing inputs), auto-submit (dashboards) | **"Filter"** for server-side narrowing, **"Search"** for client-side text matching |
| No data returned | "No Results Found" (search), "No domains found" (input error), "No countries found" (component), "No findings available" (hard-coded), "No findings found" (input error) | **"No results found"** for empty-after-filter, **"No data available"** for genuinely empty datasets |
| Something went wrong | `ErrorBox` with stack trace (search), collapsible `<details>` (chart), "Unable to retrieve the data" (hard-coded, outages), silent swallow (most pages) | Standardized error component with i18n message + optional details |
| Loading in progress | Skeleton rows (search), `ChartSpinLoader` (charts), `GridLoader` (listings), full-page skeleton (network) | Keep current pattern but document which loader goes where |
| "Recent measurements" | `Domain.RecentMeasurements.Title` i18n key used on all dashboards (country/domain/network) | **"Recent measurements"** — consistent, already uses one i18n key |
| Date range | `Search.Sidebar.From` / `Search.Sidebar.Until` (search sidebar), same keys reused in domain/network forms | **"From" / "Until"** — consistent across all date forms |
| Submit action | Explicit "Filter Results" button (search), auto-submit on change (dashboards), debounced input (listings) | Document per pattern; no UI change needed |

### i18n Keys in Active Use (English values)

```
Search.Sidebar.Button.FilterResults = "Filter Results"
Search.Results.Empty.Heading        = "No Results Found"
Search.Results.Empty.Description    = "Please try changing the filters to get better results."
Search.Error.Message                = (markdown, translated)
Search.Error.Details.Label          = "Server Response"
Search.Button.LoadMore              = "Load more"

Domain.RecentMeasurements.Title     = "Recent measurements"
Domain.Button.SearchResults         = "Search Results"
Domain.CountriesBlocking.NoCountries = "According to OONI data, no countries are currently blocking {domain}"

Network.NoData.Title                = "Let's collect more data!"
Network.NoData.Text                 = "We don't have enough data for this network..."

Domains.SearchError                 = "No domains found"
Networks.SearchError                = "No networks found"
Findings.Index.SearchError          = "No findings found"
Countries.Search.NoCountriesFound   = "No countries found with {searchTerm}"

Country.Overview.FeaturedResearch.None = "We have not published a research report..."
```

---

## 7. Known Inconsistencies & Issues

These are discrepancies between documented/intended behavior and actual code behavior, or internal inconsistencies worth tracking.

### 🔴 Critical

| # | Issue | Location | Detail |
|---|---|---|---|
| 1 | **Recent Measurements errors silently swallowed** | `components/RecentMeasurements.js:17` | `error` is destructured from `useSWR` but never rendered. Users see the spinner disappear and nothing appear, indistinguishable from "no data". |
| 2 | **Network calendar error never rendered** | `pages/as/[probe_asn].js:200` | `calendarDataError` is captured from SWR but the render logic only checks `calendarData === undefined` (loading) and `calendarData.length === 0` (empty). A failed fetch leaves `calendarData` as `undefined` forever, showing a permanent loading skeleton. |
| 3 | **Domain page double-fetches recent measurements** | `pages/domain/[domain].js:173–180` + `components/RecentMeasurements.js` | `DomainDashboard` makes its own `useSWR` call to check `recentMeasurements.length` for conditional rendering, then passes pre-fetched data as a prop to `RecentMeasurements`, which **also** makes its own SWR call internally. The component's internal SWR call uses the same key, so SWR dedup may save the second request, but the architecture is inconsistent with how Country and Network pages use the component (they don't pre-fetch). |
| 4 | **Findings errors not surfaced in Country overview** | `components/country/Overview.js:38–41` | `findingsError` is destructured from `useFindings` but only `isFindingsLoading` is passed to `FindingsSection`. If the findings API fails, users see the loading spinner disappear and "No findings available" — same as a genuinely empty result. |

### 🟡 Moderate

| # | Issue | Location | Detail |
|---|---|---|---|
| 5 | **"No findings available" is hard-coded English** | `components/FindingsSection.tsx:59` | The string `"No findings available"` is not wrapped in `FormattedMessage` or `useIntl`. It will not be translated. |
| 6 | **"Unable to retrieve the data" is hard-coded English** | `components/ThirdPartyDataChart.js:197` | Same issue — not i18n-wrapped. |
| 7 | **Domains/Networks loading heuristic is fragile** | `pages/domains.js:163`, `pages/networks.js:120` | Loading state is inferred from `displayData.length === 0`. If the API genuinely returns zero domains/networks, the `GridLoader` would show indefinitely. Should use SWR's `isLoading` instead. |
| 8 | **Findings list silent empty state** | `pages/findings/index.js:118` | When `sortedAndFilteredData` is empty and there's no active search, the grid is simply not rendered with no message. Users see filters but nothing below them. |
| 9 | **Listing pages lose filter state on navigation** | All listing pages | Filter state lives in `useState`, not URL. Using browser back/forward or navigating away and back loses all filter selections. The Findings page partially addresses this with `?theme=` URL param, but search text and sort order are still lost. |
| 10 | **Search page `failure` param logic is counterintuitive** | `pages/search.js:58–64`, `components/search/FilterSidebar.js:107–113` | URL `failure=false` means "hide failures" (correct). URL `failure=true` means "show everything including failures" but the API receives `failure=null` (no filter). The checkbox label says "Hide failed" but the URL param name is `failure`, creating a double-negative. |

### 🟢 Minor

| # | Issue | Location | Detail |
|---|---|---|---|
| 11 | **`simpleFetcher` base URL mismatch** | `services/fetchers.js:4` | `simpleFetcher` uses `NEXT_PUBLIC_USER_FEEDBACK_API` as its base URL, but search page's `measurementsFetcher` uses `NEXT_PUBLIC_OONI_API` directly. The `RecentMeasurements` component uses `simpleFetcher` which goes to `USER_FEEDBACK_API`. This works because both APIs serve the same `/api/v1/measurements` endpoint, but it's architecturally confusing. |
| 12 | **Chart error renders alongside chart** | `components/Chart.js:102–113` | When a chart has an error, the error `<details>` box is rendered **below** the chart area, but the chart area itself renders with `chartData = null` (from `GridChart`). Depending on `GridChart`'s null handling, this may show an empty chart area above the error. |
| 13 | **Search `revalidateOnFocus: false` but no `dedupingInterval`** | `pages/search.js:179` | Search SWR config disables focus revalidation but doesn't set a dedup interval. Rapid filter clicks could trigger redundant requests. Charts and recent measurements both set `dedupingInterval: 10 * 60 * 1000`. |
| 14 | **Category filter visibility tied to `showConfirmedFilter`** | `components/search/FilterSidebar.js:363` | The category code dropdown is wrapped in `{showConfirmedFilter && (...)}`, which means it's only visible when `test_name` is `web_connectivity` or `Any`. This is correct (categories only apply to web connectivity tests), but the variable name `showConfirmedFilter` is misleading — it controls both the "Confirmed" radio button and the category dropdown. |
| 15 | **`torsf` error status defaultMessage is "Anomaly"** | `components/search/ResultsList.js:159` | The `Search.torsf.Results.Error` message has `defaultMessage: 'Anomaly'` instead of `'Error'`. This is likely a copy-paste bug. |

---

## Appendix A: API Endpoints Reference

| Endpoint | Base URL | Used By |
|---|---|---|
| `GET /api/v1/measurements` | `OONI_API` | Search, Recent Measurements |
| `GET /api/v1/aggregation` | `USER_FEEDBACK_API` (via fetchers) | Charts (MAT), Network Calendar |
| `GET /api/_/domain_metadata` | `OONI_API` (SSR) | Domain dashboard |
| `GET /api/_/domains` | `USER_FEEDBACK_API` | Domains list |
| `GET /api/_/networks` | `USER_FEEDBACK_API` | Networks list |
| `GET /api/_/countries` | `OONI_API` (ISR) | Countries list |
| `GET /api/_/asnmeta` | `OONI_API` (SSR) | Network dashboard |
| `GET /api/v1/incidents/search` | `USER_FEEDBACK_API` | Findings (list + country overview) |
| `GET /api/cloudflare` | Next.js API route (proxied) | Third-party outages |
| `GET /api/ioda` | Next.js API route (proxied) | Third-party outages |
| `GET /ooni/{tag}` | `ooni.org` page index (SSR) | Reports/research articles |

## Appendix B: Component → Page Map

```
FilterSidebar ─────────── /search
ResultsList ───────────── /search, RecentMeasurements
Loader (skeleton) ─────── /search
Chart ─────────────────── /country, /domain, /as
GridChart ─────────────── (inside Chart)
RecentMeasurements ────── /country, /domain, /as
FindingsSection ───────── /country (Overview), thematic pages
ReportsSection ────────── /country (Overview), thematic pages
ThirdPartyDataChart ───── /country, /as
Form (domain) ─────────── /domain, /as
Form (as) ─────────────── /country
CallToActionBox ───────── /as (empty calendar)
VirtualizedGrid ───────── /domains, /networks
GridLoader ────────────── /domains, /networks
useFilterWithSort ─────── /domains, /networks, /findings
useFindings ───────────── /findings, /country (Overview)
```
