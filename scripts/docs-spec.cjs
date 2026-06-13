// Single source of truth for the "Reading the data" documentation.
//
// This file is consumed by:
//   - scripts/gen-docs.js      -> data/reading-the-data.json (the public in-app page)
//                              -> docs/reading-the-data.md   (the maintainer-facing copy)
//   - scripts/validate-docs.js -> structure + key-drift checks against the real source
//
// It is a plain CommonJS module (scripts/ is excluded from biome and tsconfig), so it
// may use comments and stays readable. Keep the prose behavior-specific: describe what a
// user actually sees while browsing, switching filters, and sharing/reopening a link.
//
// After editing this file run `yarn script:gen-docs` and commit the regenerated artifacts,
// otherwise `yarn script:validate-docs` (and CI) will fail the freshness check.
//
// `pages[].route` + `pages[].symbol` are the STRUCTURE pointers (a file under pages/ and its
// default export). `bindings[]` are the KEY-DRIFT pointers: the validator re-extracts each key
// set from the live source and compares it to `expected`, so a filter/axis added, removed or
// renamed in code without updating this file fails the build.

const meta = {
  route: '/docs/reading-the-data',
  title: 'Reading the data',
  subtitle:
    'How to read each OONI Explorer page, what the filters change, and why a shared link reopens the same view.',
  intro:
    'OONI Explorer presents network-measurement data gathered around the world. This guide explains, for each kind of page, **what it shows**, **how changing the filters changes what you see**, and **what happens when you share a link and someone reopens it**.\n\nThe single most useful thing to know: on the data pages, the **web address (URL) captures the current view**. The filters you pick are written into the address, so copying the address shares exactly what you are looking at — and opening that address rebuilds the same result. The catalog/index pages are the one exception (noted below).',
}

const pages = [
  {
    id: 'search',
    title: 'Search',
    route: 'search.js',
    symbol: 'Search',
    scope:
      'Every individual measurement OONI has collected, newest first (50 per page). The whole list is driven by the filter sidebar on the left.',
    whyDifferent:
      'Search has no fixed subject. Unlike the country, network and domain dashboards, the result list is simply whatever the filters select, and it refreshes the moment you change them.',
    sections: [
      {
        id: 'search-results',
        heading: 'Reading a result row',
        body: 'Each row is one measurement and links to its detail page. A coloured tag shows the outcome, in this priority: **Error** (the test could not complete), **Confirmed** blocked (e.g. a block page was served), **Anomaly** (signs of blocking, shown with the blocking type when known), or **Reachable / OK**.',
      },
    ],
    filters: [
      { key: 'probe_cc', label: 'Country', shownWhen: 'always', note: 'Measurements collected in that country.' },
      { key: 'probe_asn', label: 'Network (ASN)', shownWhen: 'always', note: 'One network/operator, e.g. AS12345.' },
      { key: 'since', label: 'From date', shownWhen: 'always', note: 'Inclusive start. A bare /search fills in 30 days ago.' },
      { key: 'until', label: 'Until date', shownWhen: 'always', note: 'End of the window. A bare /search fills in tomorrow.' },
      { key: 'test_name', label: 'Test', shownWhen: 'always', note: 'Which OONI test, e.g. Web Connectivity. Default is Any.' },
      { key: 'category_code', label: 'Website category', shownWhen: 'web tests only', note: 'Only for web tests, e.g. NEWS, HUMR.' },
      { key: 'domain', label: 'Domain', shownWhen: 'web tests only', note: 'A specific website host.' },
      { key: 'input', label: 'Input (URL)', shownWhen: 'web tests only', note: 'A specific tested URL.' },
      { key: 'only', label: 'Status', shownWhen: 'Confirmed for Web Connectivity, Anomalies for messaging/circumvention tests', note: 'all, confirmed, or anomalies.' },
      { key: 'failure', label: 'Hide failed measurements', shownWhen: 'always', note: 'A checkbox; when on it is written as failure=false to drop measurements that failed to run.' },
      { key: 'ooni_run_link_id', label: 'OONI Run link', shownWhen: 'always', note: 'Measurements from a specific OONI Run link.' },
    ],
    chartCards: [],
    shareReopenNotes:
      'Every filter lives in the web address. After filtering you might see something like `?probe_cc=IR&test_name=web_connectivity&category_code=NEWS&since=2024-01-01&until=2024-02-01&only=anomalies`. Copy that address to share the exact list. Reopening it rebuilds the identical results: the page reads the address to re-run the query, and the sidebar pre-fills every field from the same values. Note that a bare `/search` link is not empty — it fills in a default last-30-days window, so whoever you share it with sees recent data rather than nothing.',
  },

  {
    id: 'mat',
    title: 'MAT chart (aggregated view)',
    route: 'chart/mat.js',
    symbol: 'MeasurementAggregationToolkit',
    scope:
      'Counts across many measurements at once, drawn as stacked bars (and a grid of charts when you pick two dimensions). MAT stands for Measurement Aggregation Toolkit.',
    whyDifferent:
      'You choose the axes and the time granularity rather than a single subject, and the chart is recomputed on the server from your selection. It is the only page whose entire purpose is the configurable aggregation.',
    sections: [
      {
        id: 'mat-bars',
        heading: 'What a bar means',
        body: 'Each bar is one time bucket (for example a day). Its stacked segments are **counts of measurements by outcome**. Click a bar to see the per-outcome numbers and a "View measurements" link that opens Search narrowed to that exact bucket.',
      },
      {
        id: 'mat-axes',
        heading: 'Choosing axes and granularity',
        body: 'The **X axis** is usually time, but can be category or country. Setting a **Y axis** turns the single chart into a grid, one row per value (per domain, per country, etc.). The **time granularity** is automatically narrowed to what the date span allows, and a confirmation appears before very wide ranges.',
      },
    ],
    filters: [
      { key: 'test_name', label: 'Test', shownWhen: 'always', note: 'Which OONI test to aggregate. Defaults to Web Connectivity.' },
      { key: 'probe_cc', label: 'Country', shownWhen: 'always', note: 'Optional; limit to one country.' },
      { key: 'probe_asn', label: 'Network (ASN)', shownWhen: 'always', note: 'Optional; limit to one network.' },
      { key: 'since', label: 'From date', shownWhen: 'always', note: 'Start of the window.' },
      { key: 'until', label: 'Until date', shownWhen: 'always', note: 'End of the window.' },
      { key: 'axis_x', label: 'X axis', shownWhen: 'always', note: 'measurement_start_day (time), category_code, or probe_cc.' },
      { key: 'axis_y', label: 'Y axis (rows)', shownWhen: 'always', note: 'domain, category_code, probe_cc, probe_asn, or none. Setting it makes a grid, one row per value.' },
      { key: 'time_grain', label: 'Time granularity', shownWhen: 'always', note: 'hour, day, week or month, narrowed to fit the date span.' },
      { key: 'domain', label: 'Domain', shownWhen: 'web tests only', note: 'A specific website host.' },
      { key: 'input', label: 'Input (URL)', shownWhen: 'web tests only', note: 'A specific tested URL.' },
      { key: 'category_code', label: 'Website category', shownWhen: 'web tests only', note: 'A website category, e.g. NEWS.' },
      { key: 'ooni_run_link_id', label: 'OONI Run link', shownWhen: 'always', note: 'Measurements from a specific OONI Run link.' },
    ],
    chartCards: [
      { key: 'confirmed_count', label: 'Confirmed', color: 'red', note: 'Confirmed blocked, e.g. a block page was detected.' },
      { key: 'anomaly_count', label: 'Anomaly', color: 'yellow', note: 'Signs of blocking, but not confirmed.' },
      { key: 'failure_count', label: 'Failure', color: 'gray', note: 'The test could not complete, often a network error.' },
      { key: 'ok_count', label: 'OK', color: 'green', note: 'Reachable, with no anomaly.' },
    ],
    shareReopenNotes:
      'The chart is fully described by the web address: `test_name`, `since`, `until`, `axis_x`, `axis_y`, `time_grain`, plus any `probe_cc`, `probe_asn`, `domain`, `input` or `category_code`. Share the address after pressing Show Chart and the recipient sees the same chart — the form fills in from the address and the aggregation re-runs. A link with no parameters fills in a default (Web Connectivity, last month, by day). One caveat: if a saved axis is not valid for the chosen test, or you switch to a single country, MAT silently resets that axis, so a hand-edited address may snap back to a default axis.',
  },

  {
    id: 'country',
    title: 'Country page',
    route: 'country/[countryCode].js',
    symbol: 'Country',
    scope:
      'Everything OONI knows about one country: an overview (measurement and network counts, a year-long activity calendar), notable findings, featured research, then website, app and outage sections.',
    whyDifferent:
      'It is the single-country command centre — an editorialized overview plus OONI website/app charts and third-party outage data, all scoped to one country.',
    sections: [
      {
        id: 'country-sections',
        heading: 'What the page shows',
        body: 'Top to bottom: **Overview** (counts and a calendar), **Findings** (notable censorship events), **Reports** (featured research articles), **Websites**, **Apps**, and **Outages**. The Outages section is third-party connectivity data, not OONI measurements.',
      },
      {
        id: 'country-filter',
        heading: 'The date filter',
        body: 'A single date-range control re-runs all of the charts for the chosen window. Outcomes in the charts use the same colours as the MAT chart (confirmed, anomaly, failure, ok).',
      },
    ],
    filters: [
      { key: 'countryCode', label: 'Country (in the address path)', shownWhen: 'always', note: 'Part of the path, e.g. /country/IR. It is validated on the server: an unknown code shows a 404 and a lowercase code redirects to uppercase.' },
      { key: 'since', label: 'From date', shownWhen: 'always', note: 'Start of the window.' },
      { key: 'until', label: 'Until date', shownWhen: 'always', note: 'End of the window.' },
    ],
    chartCards: [],
    shareReopenNotes:
      'The country is in the path (`/country/IR`) and the date window is in the address (`?since=…&until=…`). Sharing the address reopens the same country and window; changing only the dates updates the charts without a full page reload. A bare `/country/IR` fills in a default recent window.',
  },

  {
    id: 'network',
    title: 'Network (ASN) page',
    route: 'as/[probe_asn].js',
    symbol: 'NetworkDashboard',
    scope:
      'Everything about one network/operator (an ASN): which countries it was measured in, totals and first/last measurement dates, a long-range activity calendar, then website/app/circumvention charts and outages.',
    whyDifferent:
      'It answers "what has this one network been doing, where, and for how long" — leading with a per-country coverage list and a multi-year activity calendar before the charts.',
    sections: [
      {
        id: 'network-sections',
        heading: 'What the page shows',
        body: 'A list of the **countries** this network was measured in, a **summary** (total measurements, first and last measurement dates), an **activity calendar**, then the website, app and circumvention charts, an outages section, and recent measurements.',
      },
      {
        id: 'network-filter',
        heading: 'Date and country filter',
        body: 'A date range plus an optional country, to narrow the network’s activity to one place.',
      },
    ],
    filters: [
      { key: 'probe_asn', label: 'Network (in the address path)', shownWhen: 'always', note: 'Part of the path, e.g. /as/AS12345. Validated on the server.' },
      { key: 'since', label: 'From date', shownWhen: 'always', note: 'Start of the window.' },
      { key: 'until', label: 'Until date', shownWhen: 'always', note: 'End of the window.' },
      { key: 'probe_cc', label: 'Country', shownWhen: 'always', note: 'Optional; narrows the network’s data to one country.' },
    ],
    chartCards: [],
    shareReopenNotes:
      'The network is in the path; the date range and optional country are in the address. Sharing reopens the same view — the page validates the network on the server, and the date/country controls fill in from the address.',
  },

  {
    id: 'domain',
    title: 'Domain (website) page',
    route: 'domain/[domain].js',
    symbol: 'DomainDashboard',
    scope:
      'One website/host: its category, a chart pivoted by country, a list of countries with confirmed blocking, and recent measurements.',
    whyDifferent:
      'It is the per-website reachability view — it pivots the data by country to answer "which countries are blocking this site".',
    sections: [
      {
        id: 'domain-sections',
        heading: 'What the page shows',
        body: 'The site’s **category**, a Web Connectivity chart broken down **by country**, a **Blocking countries** grid derived from that chart, and recent measurements. If you open a non-canonical host, a note points you to the canonical one.',
      },
      {
        id: 'domain-filter',
        heading: 'Date and country filter',
        body: 'A date range plus an optional country to focus on one place.',
      },
    ],
    filters: [
      { key: 'domain', label: 'Domain (in the address path)', shownWhen: 'always', note: 'Part of the path, e.g. /domain/twitter.com.' },
      { key: 'since', label: 'From date', shownWhen: 'always', note: 'Start of the window.' },
      { key: 'until', label: 'Until date', shownWhen: 'always', note: 'End of the window.' },
      { key: 'probe_cc', label: 'Country', shownWhen: 'always', note: 'Optional; narrows to one country.' },
    ],
    chartCards: [],
    shareReopenNotes:
      'The domain is in the path; the date range and optional country are in the address. Sharing reopens the same site and window.',
  },

  {
    id: 'thematic',
    title: 'Thematic pages (Circumvention, Human Rights, News Media, Social Media)',
    route: 'circumvention.js',
    symbol: 'Page',
    scope:
      'A topic across a fixed, curated basket of well-known sites (and, for some themes, apps) worldwide — for example circumvention tools or news outlets.',
    whyDifferent:
      'There is no single subject and no flat measurement list: the page leads with findings and research, then shows one small chart per curated site or app in the basket.',
    sections: [
      {
        id: 'thematic-sections',
        heading: 'What the page shows',
        body: 'An introduction, a **Findings** section, a **Reports** section, then a filter, and finally one chart per **app** and per **website** in the theme’s basket.',
      },
      {
        id: 'thematic-filter',
        heading: 'The filter',
        body: 'Pick the countries and which of the theme’s sites/apps to show.',
      },
    ],
    filters: [
      { key: 'probe_cc', label: 'Country / countries', shownWhen: 'always', note: 'Which countries to chart.' },
      { key: 'since', label: 'From date', shownWhen: 'always', note: 'Start of the window.' },
      { key: 'until', label: 'Until date', shownWhen: 'always', note: 'End of the window.' },
    ],
    chartCards: [],
    shareReopenNotes:
      'The chosen countries and dates are in the address, and the per-site charts redraw from them, so a shared link reopens the same selection.',
  },

  {
    id: 'measurement',
    title: 'Measurement detail',
    route: 'm/[measurement_uid].js',
    symbol: 'Measurement',
    scope:
      'A single test result: a coloured verdict banner, test-specific detail, and the raw measurement data.',
    whyDifferent:
      'It is the leaf view of one measurement — a verdict over forensic, test-specific detail and the raw data, not a list or an aggregate.',
    sections: [
      {
        id: 'measurement-verdict',
        heading: 'The verdict banner',
        body: 'The coloured hero shows the outcome: **OK / reachable** (green), **Anomaly** (yellow), **Confirmed** blocked (red), or **Error / down** (grey) when the test could not complete.',
      },
      {
        id: 'measurement-raw',
        heading: 'Test detail and raw data',
        body: 'Below the banner: test-specific evidence, then a collapsible **raw measurement** (the full JSON) that you can download.',
      },
    ],
    filters: [
      { key: 'measurement_uid', label: 'Measurement id (in the address path)', shownWhen: 'always', note: 'Part of the path, e.g. /m/20240101…. Older /measurement/<report_id> links redirect here, and these pages are not indexed by search engines.' },
    ],
    chartCards: [],
    shareReopenNotes:
      'The measurement id is in the path, so the link always reopens the exact same result. There are no filters to lose.',
  },

  {
    id: 'index',
    title: 'Index & catalog pages (Countries, Networks, Websites)',
    route: 'countries.js',
    symbol: 'Countries',
    scope:
      'Browseable catalogs: all measured countries (grouped by region), all networks, and all tested websites — each a grid of cards linking into the detail pages above.',
    whyDifferent:
      'These are starting points, not data views: Countries is grouped by region, Networks sorts by measurement count, and Websites adds a category filter.',
    sections: [
      {
        id: 'index-lists',
        heading: 'What the pages show',
        body: 'A search box (and, on some, sort or category controls) above a grid of cards. Click a card to open that country, network or website.',
      },
    ],
    filters: [
      { key: 'search/sort', label: 'Search and sort (on the page)', shownWhen: 'always', note: 'These controls filter the cards on the page only.' },
    ],
    chartCards: [],
    shareReopenNotes:
      'Important difference from the data pages above: the search, sort and category controls on these catalog pages are **not** stored in the web address. Sharing the link reopens the **full** catalog, not your filtered or sorted view — re-apply the filter after opening.',
  },
]

// KEY-DRIFT bindings. Each entry tells the validator where to find a key set in the live
// source and how to extract it. `kind` selects the extractor in scripts/validate-docs.js:
//   stringArray     -> a `const NAME = ['a', 'b', ...]` array of strings
//   objectKeys      -> the top-level keys of a `const NAME = { a: ..., b: ... }` object
//   tupleArrayHead  -> first element of each row in `const NAME = [['a', ...], ['b', ...]]`
//                      (comment-only lines are ignored)
//   objectCountKeys -> object keys ending in `_count` (minus `ignore`)
//   timeGrainMessages -> the <key> of each `MAT.Form.TimeGrainOption.<key>` message id
// `structureToken` (optional) overrides the default `const <symbol>` existence regex.
const bindings = [
  {
    id: 'search.supportedParams',
    sourceFile: 'pages/search.js',
    symbol: 'supportedParams',
    kind: 'stringArray',
    expected: ['probe_cc', 'domain', 'input', 'category_code', 'probe_asn', 'test_name', 'since', 'until', 'failure', 'ooni_run_link_id'],
  },
  {
    id: 'search.queryToFilterMap',
    sourceFile: 'components/search/FilterSidebar.js',
    symbol: 'queryToFilterMap',
    kind: 'objectKeys',
    expected: ['domain', 'input', 'ooni_run_link_id', 'category_code', 'probe_cc', 'probe_asn', 'test_name', 'since', 'until', 'only', 'failure'],
  },
  {
    id: 'mat.xAxisOptions',
    sourceFile: 'components/aggregation/mat/Form.js',
    symbol: 'xAxisOptions',
    kind: 'tupleArrayHead',
    expected: ['measurement_start_day', 'category_code', 'probe_cc'],
  },
  {
    id: 'mat.yAxisOptions',
    sourceFile: 'components/aggregation/mat/Form.js',
    symbol: 'yAxisOptions',
    kind: 'tupleArrayHead',
    expected: ['domain', 'category_code', 'probe_cc', 'probe_asn', ''],
  },
  {
    id: 'mat.timeGrain',
    sourceFile: 'components/aggregation/mat/Form.js',
    symbol: null,
    structureToken: 'MAT\\.Form\\.TimeGrainOption\\.month',
    kind: 'timeGrainMessages',
    expected: ['hour', 'day', 'week', 'month'],
  },
  {
    id: 'mat.colorMap',
    sourceFile: 'components/aggregation/mat/colorMap.js',
    symbol: 'colorMap',
    kind: 'objectCountKeys',
    ignore: ['measurement_count'],
    expected: ['confirmed_count', 'anomaly_count', 'failure_count', 'ok_count'],
  },
]

module.exports = { meta, pages, bindings }
