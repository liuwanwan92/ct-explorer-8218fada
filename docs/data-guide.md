# OONI Explorer Data Interpretation Guide

> Auto-generated from `public/static/lang/en.json` on 2026-06-13
> Total DataGuide keys: 79

---

## Table of Contents

- [Countries List](#countries) (5 keys)
- [Country Page](#country) (5 keys)
- [Domain Page](#domain) (5 keys)
- [Domains List](#domains) (5 keys)
- [Finding Detail](#findingdetail) (3 keys)
- [Findings Index](#findings) (5 keys)
- [Landing Page](#landing) (4 keys)
- [Measurement Aggregation Toolkit](#mat) (5 keys)
- [Measurement Detail](#measurement) (3 keys)
- [Network/AS Page](#network) (5 keys)
- [Networks List](#networks) (5 keys)
- [Search Results](#search) (5 keys)
- [Thematic Pages](#thematic) (5 keys)
- [Glossary (Common Concepts)](#glossary) (12 keys)

---

## Countries List

**URL**: `/countries`
**Page type key**: `Countries`

### Charts

*i18n key: `DataGuide.Countries.Charts`*

### Country Cards

Countries are displayed in a grid, grouped by continent/region. Each card shows:
- Country flag
- Country name
- Total measurement count

Cards are sorted alphabetically within each region group. The measurement count gives a rough sense of how much data has been collected in each country.

---

### Difference

*i18n key: `DataGuide.Countries.Difference`*

### Countries vs Other Pages

- **Countries vs Country page**: This page lists all countries. The Country page drills into a single country's censorship profile.
- **Countries vs Search**: This page is a directory. Search lets you find specific measurements within countries.

---

### Filters

*i18n key: `DataGuide.Countries.Filters`*

### Filters

- **Search**: Free-text search across country names. Debounced — results filter as you type.
- **Region links**: Jump-to navigation links at the top (Africa, Americas, Asia, etc.) scroll to the corresponding section.

---

### Overview

*i18n key: `DataGuide.Countries.Overview`*

### About This Page

The **Countries** page lists all countries where OONI Probe has collected measurements, grouped by UN geographic region (Africa, Americas, Asia, Europe, Oceania, Antarctica).

Each country card shows the country name, flag, and total measurement count. Click any card to navigate to that country's detail page.

---

### Sharing

*i18n key: `DataGuide.Countries.Sharing`*

### Sharing

The Countries page has no URL parameters — sharing always shows the full list. To share a filtered view, use the Search page with a country filter.

---

## Country Page

**URL**: `/country/[countryCode]`
**Page type key**: `Country`

### Charts

*i18n key: `DataGuide.Country.Charts`*

### Reading the Charts

- **Websites section**: Shows a grid of charts (one per domain) indicating which websites are most frequently blocked. Each chart uses the standard OK/Anomaly/Confirmed/Failed color coding.
- **Apps section**: Shows reachability charts for messaging apps (Telegram, WhatsApp, Signal, Facebook Messenger). Each chart indicates whether the app was reachable over time.
- **Outages section**: Combines OONI data with third-party signals:
  - **Cloudflare Radar**: Network traffic trends from Cloudflare's perspective
  - **IODA**: Internet outage detection from Georgia Tech (uses Google Traffic, BGP, Merit, and Ping data)

Third-party data helps corroborate whether observed anomalies are censorship or network outages.

---

### Difference

*i18n key: `DataGuide.Country.Difference`*

### Country vs Other Pages

- **Country vs Search**: The Country page has pre-built charts for one country. Search lets you filter across all countries and see individual measurements.
- **Country vs MAT**: The Country page uses fixed chart configurations optimized for country-level analysis. MAT lets you build custom charts that can span multiple countries.
- **Country vs Domain page**: The Country page shows many websites for one country. The Domain page shows one website across many countries.

---

### Filters

*i18n key: `DataGuide.Country.Filters`*

### Filters

- **Date Range** (`since` / `until`): Controls the time window for all charts on this page. Default: last 1 month. Changes are reflected in the URL for sharing.

The country itself is fixed (determined by the URL path, e.g., `/country/IR` for Iran). To compare countries, open multiple tabs.

---

### Overview

*i18n key: `DataGuide.Country.Overview`*

### About This Page

The **Country** page provides a censorship profile for a single country. It combines automated measurement data with third-party outage signals and curated research reports.

The page is organized into sections accessible via the sticky sub-menu:
- **Overview**: Summary stats (total measurements, network count, first measurement date)
- **Findings**: Human-curated censorship incident reports
- **Reports**: OONI research reports about this country
- **Websites**: Which websites are most frequently blocked
- **Apps**: Whether messaging apps (Telegram, WhatsApp, Signal) are reachable
- **Outages**: Network outage data from Cloudflare Radar and IODA

---

### Sharing

*i18n key: `DataGuide.Country.Sharing`*

### Sharing This View

The URL encodes the country code and date range:

`/country/IR?since=2024-01-01&until=2024-06-01`

Shows Iran's censorship profile for the first half of 2024. The country code is case-insensitive — `/country/ir` redirects to `/country/IR`.

---

## Domain Page

**URL**: `/domain/[domain]`
**Page type key**: `Domain`

### Charts

*i18n key: `DataGuide.Domain.Charts`*

### Reading the Charts

- **Heatmap**: Shows measurement results over time (X axis = date) by country (Y axis). Each cell is color-coded by result (OK/Anomaly/Confirmed).
- **Blocking Countries grid**: Lists all countries where this domain has been tested, with counts of confirmed, anomaly, and OK measurements per country. Country flags are shown alongside.

**Note**: In a few cases, measurements may have inaccurate geolocation — the blocking countries list reflects the country where the probe reported being, which is usually but not always accurate.

---

### Difference

*i18n key: `DataGuide.Domain.Difference`*

### Domain vs Other Pages

- **Domain vs Country page**: The Domain page shows one website across all countries. The Country page shows all websites in one country.
- **Domain vs Search**: The Domain page has a fixed heatmap view. Search can filter by domain but shows individual measurement records.
- **Domain vs MAT**: The Domain page focuses on a single domain. MAT can compare multiple domains in a 2D chart.

---

### Filters

*i18n key: `DataGuide.Domain.Filters`*

### Filters

- **Date Range** (`since` / `until`): Time window. Default: last 30 days.
- **Country** (optional): Limits the heatmap to a specific country.

The domain is fixed by the URL path (e.g., `/domain/twitter.com`). If you navigate to a non-canonical domain (e.g., `www.twitter.com`), the page shows a notice linking to the canonical domain (`twitter.com`).

---

### Overview

*i18n key: `DataGuide.Domain.Overview`*

### About This Page

The **Domain** page shows censorship data for a specific website (domain) across all countries and networks where OONI Probe has tested it.

This page helps answer: "Where is this website blocked?"

---

### Sharing

*i18n key: `DataGuide.Domain.Sharing`*

### Sharing This View

The URL encodes the domain, optional country filter, and date range:

`/domain/twitter.com?probe_cc=IR&since=2024-01-01&until=2024-06-01`

Shows Twitter blocking data from Iran for the first half of 2024.

---

## Domains List

**URL**: `/domains`
**Page type key**: `Domains`

### Charts

*i18n key: `DataGuide.Domains.Charts`*

### Domain Cards

Each card shows:
- **Domain name** (e.g., twitter.com)
- **Category badge**: The website's classification (e.g., `GRP` for Groups/Social Networking)
- **Measurement count**: How many times this domain has been tested

Some domains appear multiple times if they have different canonical forms — the page deduplicates client-side. Click any card to navigate to the Domain detail page with blocking heatmaps and country-level data.

---

### Difference

*i18n key: `DataGuide.Domains.Difference`*

### Domains vs Other Pages

- **Domains vs Domain page**: This page lists all monitored websites. The Domain page shows detailed blocking data for a single website.
- **Domains vs Search**: This page is a directory with category classification. Search lets you find specific measurements of these domains.

---

### Filters

*i18n key: `DataGuide.Domains.Filters`*

### Filters

- **Search**: Filter by domain name. Debounced — results update as you type.
- **Category Code**: Filter by website category (e.g., News Media, Human Rights, Political Criticism). There are 30 categories.
- **Sort**: Order by domain name (ascending/descending), measurement count (ascending/descending), or category. Default: measurement count descending.

---

### Overview

*i18n key: `DataGuide.Domains.Overview`*

### About This Page

The **Domains** page lists all websites that OONI Probe tests for censorship, along with their category classifications. Each domain card shows the website name, measurement count, and a category badge (e.g., NEWS, HUMR, POLR).

This page uses virtualized scrolling for performance.

---

### Sharing

*i18n key: `DataGuide.Domains.Sharing`*

### Sharing

The Domains page has no URL parameters for search, sort, or category — sharing always shows the default view. To share data for a specific domain, use the Domain detail page URL.

---

## Finding Detail

**URL**: `/findings/[id]`
**Page type key**: `FindingDetail`

### Charts

*i18n key: `DataGuide.FindingDetail.Charts`*

### Reading the Report

The finding detail page presents:
- **Title** and **short description**
- **Full report text** with context, analysis, and evidence
- **Metadata**: affected countries, ASNs, test names, domains, event type
- **Date range**: when the censorship event occurred
- **Reported by**: attribution
- **Links**: related resources and references

This is a static, human-authored report — it does not change with filters or date ranges.

---

### Difference

*i18n key: `DataGuide.FindingDetail.Difference`*

### Finding Detail vs Other Pages

- **vs Search**: A finding is a human-authored report with context and analysis. Search results are automated machine-collected measurements.
- **vs Measurement page**: Findings describe censorship events with narrative context. Measurement pages show raw test data and parsed scores for a single automated test.

---

### Overview

*i18n key: `DataGuide.FindingDetail.Overview`*

### About This Page

This page shows the full detail of a single censorship finding — a human-curated report documenting a specific censorship incident. It includes the complete report text, context, linked resources, and metadata such as affected countries, networks, and test types.

---

## Findings Index

**URL**: `/findings`
**Page type key**: `Findings`

### Charts

*i18n key: `DataGuide.Findings.Charts`*

### Finding Cards

Each finding is displayed as a card showing:
- **Title** and **short description** of the incident
- **Theme** badge (Social Media, Circumvention, News Media)
- **Date range** of the incident
- **Reported by** attribution

Click a card to open the full finding detail page with the complete report text, linked resources, and metadata.

---

### Difference

*i18n key: `DataGuide.Findings.Difference`*

### Findings vs Other Pages

- **Findings vs Search**: Findings are human-written reports about censorship events. Search returns automated OONI Probe test results.
- **Findings vs Thematic pages**: Thematic pages include findings alongside automated charts. The Findings page lists all incidents without automated data context.

---

### Filters

*i18n key: `DataGuide.Findings.Filters`*

### Filters

- **Search**: Free-text search across finding titles and descriptions. Debounced — results update as you type.
- **Theme**: Filter by theme — `All`, `Social Media`, `Circumvention`, or `News Media`.
- **Sort**: Order findings by start date or end date, ascending or descending. Default: end date descending (most recently updated first).

---

### Overview

*i18n key: `DataGuide.Findings.Overview`*

### About This Page

The **Findings** page lists human-curated censorship incident reports. Unlike automated measurements, findings are written by researchers who document specific censorship events with context and analysis.

Use this page to browse documented censorship incidents across different themes and time periods.

---

### Sharing

*i18n key: `DataGuide.Findings.Sharing`*

### Sharing This View

The URL can encode a theme pre-filter:

`/findings?theme=social_media`

Shows only social media findings. Search and sort state are client-side only and not encoded in the URL.

---

## Landing Page

**URL**: `/`
**Page type key**: `Landing`

### Charts

*i18n key: `DataGuide.Landing.Charts`*

### Coverage Chart & Highlights

The **coverage chart** shows the number of measurements collected each month. Spikes often correspond to major censorship events that prompted increased testing.

**Highlight cards** are hand-picked examples of notable censorship findings. Each card links to a specific measurement or domain page for deeper investigation. Cards are grouped by theme:
- **Political**: Government censorship of political content
- **Media**: Blocking of news outlets and media
- **LGBTQI**: Censorship of LGBTQI-related content
- **Changes**: Notable changes in censorship patterns

---

### Difference

*i18n key: `DataGuide.Landing.Difference`*

### Landing vs Other Pages

- **Landing vs Search**: The landing page shows curated highlights and global stats. Search lets you find specific measurements with full filtering control.
- **Landing vs MAT**: The landing page shows a fixed monthly coverage chart. MAT lets you create custom aggregation charts with any combination of filters.
- **Landing vs Country page**: The landing page is global. Country pages drill into a single country's censorship profile.

---

### Overview

*i18n key: `DataGuide.Landing.Overview`*

### About This Page

The landing page provides a high-level view of OONI's global censorship dataset:
- **Three global stats**: total measurement count, number of countries covered, and number of networks tested
- **Coverage chart**: monthly measurement over time showing data collection growth
- **Highlights**: curated censorship events grouped by theme (Political, Media, LGBTQI, Changes)

Use this page as a starting point to understand the scale of OONI's data and to discover notable censorship events.

---

### Sharing

*i18n key: `DataGuide.Landing.Sharing`*

### Sharing

The landing page has no filters or URL parameters, so sharing the URL always shows the same default view. To share a specific filtered view of the data, use the **Charts** (MAT) or **Search** pages instead.

---

## Measurement Aggregation Toolkit

**URL**: `/chart/mat`
**Page type key**: `MAT`

### Charts

*i18n key: `DataGuide.MAT.Charts`*

### Reading the Charts

- **1D chart** (only X axis set): A stacked bar chart where each bar shows the count of OK / Anomaly / Confirmed / Failed measurements per time period.
- **2D chart** (both axes set): A grid of row charts, one per Y-axis value. Each row shows the same stacked breakdown.

**Color coding** in bars:
- **Green**: OK (accessible)
- **Orange**: Anomaly (potential blocking)
- **Red**: Confirmed (verified blocking)
- **Gray**: Failed (test error)

Click any bar to see a tooltip with exact counts and a **View measurements** link that jumps to the Search page with that data point's filters pre-applied.

Use the **JSON / CSV** buttons to download the raw aggregation data.

---

### Difference

*i18n key: `DataGuide.MAT.Difference`*

### MAT vs Other Pages

- **MAT vs Search**: MAT shows aggregated trends (charts). Search shows individual measurements (list).
- **MAT vs Country page**: MAT lets you build any chart. The Country page has pre-configured charts focused on one country.
- **MAT vs Domain page**: MAT can compare multiple domains. The Domain page focuses on one website.

**Note**: The MAT page also has a separate **Help** panel (below this one) with a detailed FAQ and a reference table of all 30 website category codes. Use Help for technical questions; use this Data Interpretation Guide for understanding what you see.

---

### Filters

*i18n key: `DataGuide.MAT.Filters`*

### Filters

- **Country**: Filter by country. Leave as `All Countries` for global data.
- **ASN**: Filter by specific network.
- **Date Range** (`since` / `until`): Time window. Default: last 30 days.
- **Time Granularity** (`time_grain`): `hour` / `day` / `week` / `month`. Options adapt to the date range width (e.g., `hour` only available for short ranges).
- **Columns (X axis)**: What to group by on the X axis — `measurement_start_day` (default), `category_code`, or `probe_cc`.
- **Rows (Y axis)**: What to split into chart rows — `domain`, `category_code`, `probe_cc`, `probe_asn`, or none (1D bar chart).
- **Test Name**: Which OONI test to aggregate. Default: `web_connectivity`.
- **Domain / Input**: Only for web-related tests.
- **Category Code**: Only for `web_connectivity`.
- **OONI Run Link ID**: Filter by campaign.

**Large query warning**: If the date range exceeds 12 months (daily grain) or 36 months (weekly grain), a confirmation dialog warns about potential slowness.

---

### Overview

*i18n key: `DataGuide.MAT.Overview`*

### About This Page

The **Measurement Aggregation Toolkit (MAT)** is the power-user charting tool. It lets you create custom aggregation charts from real-time OONI data.

Use MAT when you want to:
- Spot censorship trends over time
- Compare blocking patterns across countries, networks, or categories
- Explore which websites are most frequently blocked in a specific context
- Download aggregated data as JSON or CSV

---

### Sharing

*i18n key: `DataGuide.MAT.Sharing`*

### Sharing This View

The URL encodes the entire chart configuration (filters, axes, time grain, data mode). Sharing reproduces the exact chart. Example:

`/chart/mat?probe_cc=IR&test_name=web_connectivity&axis_x=measurement_start_day&axis_y=category_code&since=2024-01-01&until=2024-06-01&time_grain=week`

Shows a weekly 2D chart of website blocking by category in Iran for the first half of 2024.

---

## Measurement Detail

**URL**: `/m/[measurement_uid]`
**Page type key**: `Measurement`

### Charts

*i18n key: `DataGuide.Measurement.Charts`*

### Reading the Measurement

- **Hero section**: Large color-coded status badge:
  - **Red**: Confirmed blocking
  - **Orange**: Anomaly (potential blocking)
  - **Green**: OK (accessible)
  - **Gray**: Error or test failure
  - **Blue**: Default (for performance tests like NDT/DASH)

- **Common Summary**: Country, network (ASN), and timestamp
- **Summary Text**: Human-readable interpretation of the result (e.g., "OONI data suggests twitter.com was blocked in Iran on...")
- **Test-specific details**: Varies by test type — may include DNS responses, HTTP headers, TLS certificates, protocol analysis
- **Raw data**: Expandable JSON view of the full measurement report
- **User feedback**: Logged-in users can verify or correct the measurement classification

The page supports an **embedded view** (via `?webview=true`) for iframe embedding in external sites.

---

### Difference

*i18n key: `DataGuide.Measurement.Difference`*

### Measurement vs Other Pages

- **vs Search**: Search lists many measurements. This page shows one measurement in full detail.
- **vs MAT**: MAT aggregates thousands of measurements into charts. This page is a single data point.
- **vs Findings**: Measurements are automated test results. Findings are human-authored reports that may reference multiple measurements.

---

### Overview

*i18n key: `DataGuide.Measurement.Overview`*

### About This Page

The **Measurement** page shows the full details of a single OONI Probe test result. This is the leaf node of all drill-down paths — every measurement card in Search, every bar click in MAT, every recent measurement link leads here.

Use this page to inspect the raw data, understand why a measurement was classified as confirmed/anomaly/OK, and view test-specific analysis.

---

## Network/AS Page

**URL**: `/as/[probe_asn]`
**Page type key**: `Network`

### Charts

*i18n key: `DataGuide.Network.Charts`*

### Reading the Charts

- **Calendar heatmap**: GitHub-style contribution graph showing measurement volume per day over the past 12 years. Darker = more measurements.
- **Web Connectivity chart**: Heatmap showing which domains were tested and their results over time.
- **Messaging apps charts**: Separate charts for Signal, Telegram, WhatsApp, and Facebook Messenger reachability on this network.
- **Circumvention tools charts**: Charts for Psiphon, Tor, and Tor Snowflake reachability.
- **Outages**: Third-party data from Cloudflare Radar and IODA for correlation.

---

### Difference

*i18n key: `DataGuide.Network.Difference`*

### Network vs Other Pages

- **Network vs Country page**: The Country page covers all networks in a country. The Network page covers one network across potentially multiple countries.
- **Network vs Search**: The Network page shows pre-built charts for one ASN. Search can filter by ASN but shows individual measurements.
- **Network vs MAT**: The Network page has a calendar heatmap and fixed chart categories. MAT lets you build custom aggregations.

---

### Filters

*i18n key: `DataGuide.Network.Filters`*

### Filters

- **Date Range** (`since` / `until`): Time window for all charts. Default: last 30 days.
- **Country** (optional): Limits data to measurements from this ASN collected in a specific country. The dropdown only shows countries where this ASN has data.

The ASN is fixed by the URL path (e.g., `/as/AS13335`).

---

### Overview

*i18n key: `DataGuide.Network.Overview`*

### About This Page

The **Network** (AS) page shows censorship data for a specific network — typically an ISP, mobile carrier, or hosting provider identified by its Autonomous System Number (ASN).

This page helps answer: "What is being blocked on this specific network?"

---

### Sharing

*i18n key: `DataGuide.Network.Sharing`*

### Sharing This View

The URL encodes the ASN, optional country filter, and date range:

`/as/AS13335?probe_cc=US&since=2024-01-01&until=2024-06-01`

Shows data for Cloudflare's network in the US for the first half of 2024.

---

## Networks List

**URL**: `/networks`
**Page type key**: `Networks`

### Charts

*i18n key: `DataGuide.Networks.Charts`*

### Network Cards

Each card shows:
- **ASN** (e.g., AS13335)
- **Organization name** (e.g., Cloudflare, Inc.)
- **Measurement count**: total measurements collected on this network

Click any card to navigate to the Network detail page with charts and data for that ASN.

---

### Difference

*i18n key: `DataGuide.Networks.Difference`*

### Networks vs Other Pages

- **Networks vs Network page**: This page lists all networks. The Network page shows detailed charts for a single ASN.
- **Networks vs Country page**: Networks are ISPs/carriers that span one or more countries. Country pages cover all networks within one country.

---

### Filters

*i18n key: `DataGuide.Networks.Filters`*

### Filters

- **Search**: Filter by ASN number or organization name. Debounced — results update as you type.
- **Sort**: Order by ASN (ascending/descending) or measurement count (ascending/descending). Default: measurement count descending (most active networks first).

---

### Overview

*i18n key: `DataGuide.Networks.Overview`*

### About This Page

The **Networks** page lists all networks (ISPs, mobile carriers, hosting providers, etc.) where OONI Probe has collected measurements. Each network is identified by its ASN and organization name.

This page uses virtualized scrolling for performance, as there are thousands of networks in the dataset.

---

### Sharing

*i18n key: `DataGuide.Networks.Sharing`*

### Sharing

The Networks page has no URL parameters for search or sort — sharing always shows the default sorted list. To share data for a specific network, use the Network detail page URL.

---

## Search Results

**URL**: `/search`
**Page type key**: `Search`

### Charts

*i18n key: `DataGuide.Search.Charts`*

### Understanding the Results List

Each row shows one measurement with:
- **Test name** and **target** (website URL or app name)
- **Country** flag and name
- **Network** (ASN and organization name)
- **Timestamp** of when the test was run
- **Status tag**: color-coded badge showing the result:
  - **Red (Confirmed)**: Blocking confirmed by multiple heuristics
  - **Orange (Anomaly)**: Potential blocking detected
  - **Green (OK)**: No blocking detected
  - **Gray (Error/Failed)**: Test failed, not a censorship result

Click any row to open the full measurement detail page with raw data, parsed scores, and test-specific analysis.

---

### Difference

*i18n key: `DataGuide.Search.Difference`*

### Search vs Other Pages

- **Search vs MAT**: Search shows individual measurements (one per row). MAT aggregates them into charts showing trends. Use Search to find specific events; use MAT to spot patterns.
- **Search vs Country page**: The Country page focuses on one country with pre-built charts. Search filters across all countries.
- **Search vs Domain page**: The Domain page focuses on one website across all countries. Search finds measurements of any website.
- **Search vs Findings**: Search returns automated test results. Findings are human-curated censorship incident reports.

---

### Filters

*i18n key: `DataGuide.Search.Filters`*

### Filters

- **Country**: Limits results to a specific country. `All Countries` removes this filter.
- **ASN**: The network (ISP) where the test ran. Format: `AS12345` or just `12345`.
- **Date Range** (`since` / `until`): The time window. Default: last 30 days.
- **Test Name**: The type of OONI Probe test. `Web Connectivity` checks websites. `Telegram`, `Signal`, etc. check messaging apps.
- **Category Code**: Website category (e.g., `NEWS`, `HUMR`). Only shown for `Web Connectivity`.
- **Domain**: A specific website being tested. Only shown for web-related tests.
- **Input URL**: A specific URL or IP tested. Only for web-related tests.
- **OONI Run Link ID**: Filter by measurements collected via a specific OONI Run campaign link.
- **Status**: `All Results`, `Confirmed` (blocking corroborated by multiple heuristics), or `Anomalies` (potential blocking). Status radio buttons only appear for test types that support them.
- **Hide Failed**: When checked (default), excludes tests that errored out.

---

### Overview

*i18n key: `DataGuide.Search.Overview`*

### About This Page

The **Search** page lets you find individual censorship measurements collected by OONI Probe users worldwide. Each result represents a single test run on a specific network in a specific country.

Use this page when you want to:
- Find specific measurements (e.g., tests of twitter.com in Iran)
- Browse recent censorship events
- Locate measurements to inspect in detail
- Download a list of measurements matching specific criteria

---

### Sharing

*i18n key: `DataGuide.Search.Sharing`*

### Sharing This View

The URL encodes all active filters. Copying and sharing it reproduces the exact same search. For example:

`/search?probe_cc=IR&test_name=web_connectivity&since=2024-01-01&until=2024-02-01`

Shows Web Connectivity measurements from Iran in January 2024. When someone opens this link, all filters are pre-applied.

Use the `Load More` button to paginate through results (default page size: 50). Pagination state is not encoded in the URL — sharing always shows the first page.

---

## Thematic Pages

**URL**: `/social-media, /news-media, /circumvention, /human-rights`
**Page type key**: `Thematic`

### Charts

*i18n key: `DataGuide.Thematic.Charts`*

### Reading the Charts

Charts are organized into two groups:
- **App charts** (where applicable): One chart per instant messaging or circumvention tool (e.g., Telegram, WhatsApp, Signal for Social Media; Psiphon, Tor for Circumvention).
- **Website charts**: One chart per website in the theme's domain list (e.g., Facebook, Twitter, YouTube for Social Media; BBC, NYT, Al Jazeera for News Media).

Each chart shows blocking trends over time using the standard OK/Anomaly/Confirmed color coding. Charts load lazily as you scroll down the page.

Charts only render when URL query parameters are present — use the filters to trigger chart display.

---

### Difference

*i18n key: `DataGuide.Thematic.Difference`*

### Thematic vs Other Pages

- **Thematic vs Search**: Thematic pages show pre-configured charts for topic-specific websites and apps. Search offers full filtering across all data.
- **Thematic vs Country page**: Thematic pages span multiple countries for a specific topic. Country pages span multiple topics for a specific country.
- **Thematic vs Findings**: Thematic pages include findings alongside automated charts. The Findings page lists all incidents without chart context.

---

### Filters

*i18n key: `DataGuide.Thematic.Filters`*

### Filters

- **Country**: Filter all charts to a specific country.
- **Domain/App**: Filter to show only specific websites or apps within the theme.

The theme itself is fixed by the page URL (e.g., `/social-media`, `/circumvention`). Use the horizontal tab bar at the top of the page to switch between themes.

---

### Overview

*i18n key: `DataGuide.Thematic.Overview`*

### About This Page

**Thematic pages** group censorship data around specific topics: Social Media, News Media, Circumvention Tools, and Human Rights organizations. Each page combines:
- **Findings**: Human-curated censorship incident reports related to the theme
- **Research Reports**: OONI blog posts and reports about the theme
- **Charts**: Automated blocking data for specific websites and apps related to the theme

---

### Sharing

*i18n key: `DataGuide.Thematic.Sharing`*

### Sharing This View

The URL encodes the theme, country filter, and domain/app filter:

`/social-media?probe_cc=IR`

Shows social media blocking data from Iran. Sharing reproduces the same filtered view.

---

## Glossary

Shared concepts referenced across multiple pages.

### Anomaly

*i18n key: `DataGuide.Common.Anomaly`*

### Anomaly

A measurement that shows signs of potential blocking (e.g., an HTTP error or unexpected DNS response) but where not enough heuristics agree to classify it as confirmed. Anomalies warrant further investigation — they may be censorship or false positives.

---

### CategoryCodes

*i18n key: `DataGuide.Common.CategoryCodes`*

### Website Category Codes

Websites tested by OONI Probe are classified into categories such as:
- **NEWS** (News Media), **HUMR** (Human Rights), **POLR** (Political Criticism)
- **SRCH** (Search Engines), **ANON** (Anonymization/Circumvention)
- **MMED** (Multimedia), **GRP** (Groups & Social Networking)
- **PORN** (Pornography), **GMB** (Gambling)

There are 30 categories total. Category filters are most relevant for Web Connectivity tests.

---

### Confirmed

*i18n key: `DataGuide.Common.Confirmed`*

### Confirmed Blocking

A measurement where multiple heuristics (e.g., HTTP block page detected AND DNS tampering AND TCP connection failure) agree that the target is blocked. This is the strongest signal of intentional censorship.

---

### DateRange

*i18n key: `DataGuide.Common.DateRange`*

### Date Range

Most pages let you set `since` and `until` dates to control the time window. The default is usually the last 30 days. Changing dates updates the URL, so you can share a link with a specific time window pre-applied.

---

### Failed

*i18n key: `DataGuide.Common.Failed`*

### Failed Measurement

A measurement where the test itself encountered an error (network timeout, app crash, etc.) and could not produce a result. Failed measurements are not censorship signals — they indicate a problem with the test execution.

---

### MeasurementCount

*i18n key: `DataGuide.Common.MeasurementCount`*

### Measurement Count

The total number of OONI Probe tests collected. Each measurement represents a single test run by a volunteer on a specific network in a specific country at a specific time.

---

### OK

*i18n key: `DataGuide.Common.OK`*

### OK (Accessible)

A measurement where the test completed successfully and the target (website, app, or tool) was reachable without signs of blocking.

---

### ProbeASN

*i18n key: `DataGuide.Common.ProbeASN`*

### ASN (Autonomous System Number)

Every network (ISP, mobile carrier, hosting provider, etc.) has a unique ASN. For example, `AS13335` is Cloudflare. The ASN identifies the specific network where an OONI Probe measurement was collected.

---

### ProbeCC

*i18n key: `DataGuide.Common.ProbeCC`*

### Country Code

A two-letter ISO country code (e.g., `IR` for Iran, `CN` for China, `BR` for Brazil) indicating where the measurement was collected.

---

### TestTypes

*i18n key: `DataGuide.Common.TestTypes`*

### Test Types

OONI Probe runs different types of tests:
- **Web Connectivity** (`web_connectivity`): Checks whether websites are blocked
- **Instant Messaging**: Tests for Telegram, WhatsApp, Signal, Facebook Messenger
- **Circumvention Tools**: Tests for Psiphon, Tor, Tor Snowflake
- **Performance**: NDT (speed test), DASH (video streaming)
- **Middlebox Detection**: HTTP Header Field Manipulation, HTTP Invalid Request Line

Each test type produces different data. The filters available on each page adapt to the test type selected.

---

### TimeGrain

*i18n key: `DataGuide.Common.TimeGrain`*

### Time Granularity

Controls how data points are grouped on the X-axis of aggregation charts:
- **Hour**: Best for date ranges under 8 days
- **Day**: Default; works well for most ranges
- **Week**: Suitable for ranges over 8 days
- **Month**: Best for multi-year trends

If your date range is too wide for the selected grain, a confirmation dialog will warn you about potential performance issues.

---

### URLSharing

*i18n key: `DataGuide.Common.URLSharing`*

### Sharing via URL

The URL in your browser's address bar encodes all active filters and selections. When you copy and share this URL, anyone who opens it will see the same view with the same filters applied. This works for Search, MAT, Country, Network, Domain, and Findings pages.

---

## Metadata

| Property | Value |
|---|---|
| Generated | 2026-06-13T15:11:53.177Z |
| Total keys | 79 |
| Page types | 13 |
| Common concepts | 12 |
| Source file | `public/static/lang/en.json` |
