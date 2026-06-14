# OONI Explorer 前端维护文档

> 本文档面向日常维护国家（Countries）、网络（Networks）、域名（Domains）等检索/筛选页面的开发者。
> 目标是把「改一个页面容易带坏另一个页面」的隐性知识显性化，方便改功能前先对照。

---

## 目录

1. [路由入口总览](#1-路由入口总览)
2. [公共布局层级](#2-公共布局层级)
3. [核心筛选 Hooks 与表单机制](#3-核心筛选-hooks-与表单机制)
4. [数据请求层](#4-数据请求层)
5. [加载 / 报错 / 空结果状态流转](#5-加载--报错--空结果状态流转)
6. [页面切换后参数保留机制](#6-页面切换后参数保留机制)
7. [相同筛选在不同页面表现不一样的原因](#7-相同筛选在不同页面表现不一样的原因)
8. [并发请求与旧结果回写覆盖问题](#8-并发请求与旧结果回写覆盖问题)
9. [图表与报告卡片](#9-图表与报告卡片)
10. [测试覆盖现状与缺失场景](#10-测试覆盖现状与缺失场景)
11. [高危改动清单（改之前先对照）](#11-高危改动清单改之前先对照)

---

## 1. 路由入口总览

项目使用 **Next.js Pages Router**（非 App Router），路由由 `pages/` 目录的文件结构决定。

### 1.1 首页 → 专题页入口

| 路由 | 文件 | 数据获取方式 | 入口来源 |
|---|---|---|---|
| `/` | `pages/index.tsx` | `getStaticProps`，ISR 12h 再验证 | — |
| `/countries` | `pages/countries.js` | `getStaticProps`，ISR 12h 再验证 | 导航栏 |
| `/country/[countryCode]` | `pages/country/[countryCode].js` | `getServerSideProps` + `Promise.allSettled` | 国家列表点击 / 搜索结果跳转 |
| `/domains` | `pages/domains.js` | 客户端 SWR（`/api/_/domains`） | 导航栏子菜单 |
| `/domain/[domain]` | `pages/domain/[domain].js` | `getServerSideProps`（元数据）+ 客户端 SWR | 域名列表点击 |
| `/networks` | `pages/networks.js` | 客户端 SWR（`/api/_/networks`） | 导航栏子菜单 |
| `/as/[probe_asn]` | `pages/as/[probe_asn].js` | `getServerSideProps` + 客户端 SWR | 网络列表点击 |
| `/search` | `pages/search.js` | 客户端 SWR，完全由 URL query 驱动 | 导航栏 |
| `/chart/mat` | `pages/chart/mat.js` | 客户端 SWR，完全由 URL query 驱动 | 导航栏 |
| `/social-media` | `pages/social-media.js` | `getServerSideProps` → `getThematicData()` | 导航栏 Censorship 子菜单 |
| `/news-media` | `pages/news-media.js` | 同上 | 同上 |
| `/circumvention` | `pages/circumvention.js` | 同上 | 同上 |
| `/m/[measurement_uid]` | `pages/m/[measurement_uid].js` | 测量详情页 | 搜索结果点击 |

### 1.2 重定向规则

- `/experimental/mat` → `/chart/mat`（永久重定向，在 `next.config.js` 中配置，**参数会完整保留**）
- `/measurement/...` → `/m/...`（页面内重定向，兼容旧链接）
- `/country/ca` → `/country/CA`（`getServerSideProps` 中做大小写纠正）

### 1.3 导航结构

`components/NavBar.js` 包含主导航项：Findings、Censorship（子菜单含 social-media / news-media / circumvention / domains / networks）、Countries、Charts、Search。

当用户处于专题页（`/social-media`、`/news-media`、`/circumvention`、`/domains`、`/networks`）时，`SubMenu` 组件条件性出现，提供上下文相关的子导航链接。

---

## 2. 公共布局层级

```
pages/_app.tsx
  └─ LocaleProvider (react-intl，动态加载 locale JSON)
      └─ Layout (components/Layout.js)
          └─ UserProvider (认证上下文)
              ├─ Header (meta 标签、favicon、canonical URL)
              ├─ NavBar (logo、导航项、语言选择器、移动菜单)
              │   └─ SubMenu (专题页条件性出现的子导航)
              ├─ {children}  ← 各页面内容
              └─ Footer (OONI 链接、版权)
```

### 2.1 Layout 的条件行为（`components/Layout.js`）

| 行为 | 条件 | 说明 |
|---|---|---|
| 导航栏透明（覆盖渐变背景） | 首页 `/` 或测量详情页 `/m/*` | `navbarColor = null` |
| 导航栏蓝色背景 `bg-blue-500` | 其他所有页面 | `navbarColor = "bg-blue-500"` |
| 导航栏吸顶 `sticky top-0` | `/countries`、`/domains`、`/networks`、`/findings`、`/search`、专题页、国家详情页 | 用 `StyledStickyNavBar` 包裹 |
| 隐藏导航栏和页脚 | `isEmbeddedView = true` | iframe / widget 嵌入场景 |

### 2.2 吸顶组件层级（`components/SharedStyledComponents.js`）

| 组件 | `top` 值 | `z-index` | 用途 |
|---|---|---|---|
| `StyledStickyNavBar` | `0` | `100` | 主导航栏吸顶 |
| `StyledStickySubMenu` | `62px` | `99` | 子导航/筛选栏吸顶（紧贴主导航下方） |
| `StickySubMenu` | 可通过 `topClass` 覆盖 | `99` | Domains / Networks / 国家详情页的标题+筛选栏 |
| `StickySubMenuUpdated` | 可通过 `topClass` 覆盖 | `99` | 专题页的标题+菜单链接 |

**⚠️ 易踩的坑**：`StickySubMenu` 在 Domains 和 Networks 页面传入了 `topClass="top-[116px]"`，因为这两个页面的 SubMenu 在专题子导航下方。如果你修改了导航栏高度或增加了新的吸顶层，这里的像素值需要同步调整，否则会出现筛选栏被遮挡或重叠。

---

## 3. 核心筛选 Hooks 与表单机制

项目中**没有统一的筛选框架**——不同类型的页面用了不同的筛选机制，这是最容易改出 bug 的根源。

### 3.1 `useFilterWithSort`（客户端筛选）

**文件**：`hooks/useFilterWithSort.js`
**使用页面**：`/domains`、`/networks`

```
输入：initialSortValue, initialCategoryValue
输出：searchValue, sortValue, setSortValue, categoryValue, setCategoryValue, debouncedSearchHandler
```

- 所有状态都是 **本地 useState**，不写入 URL
- 搜索框有 200ms 防抖（`lodash.debounce`）
- 数据由 SWR 一次性全量拉取，然后在前端做 sort + filter
- Domains 页面额外支持 `categoryValue`（分类筛选），Networks 页面不支持

**⚠️ 关键特征**：这个 hook 的状态**不会跨页面保留**——用户从 `/domains` 导航到 `/networks` 再回来，搜索词和排序会重置。

### 3.2 `useFindings`（Findings/Incidents 专用）

**文件**：`hooks/useFindings.js`
**使用页面**：`/findings` 及相关页面

- 包装了 SWR + `simpleFetcher`
- 内置排序（`sortData`）、日期转换（`convertDatesData`）、文本过滤（`filterData`）
- 过滤支持 NFD 归一化（去除变音符号后匹配），适合搜索各国语言的事件标题
- 过滤未发布（`published === false`）的条目

### 3.3 react-hook-form + URL query（服务端筛选）

**使用页面**：`/search`、`/chart/mat`、`/country/[cc]`、`/domain/[domain]`、`/as/[asn]`、专题页

这些页面**没有用 `useFilterWithSort`**，而是用 `react-hook-form` 的 `Controller` 组件管理表单，表单提交时通过 `router.push({ query })` 把参数同步到 URL，URL 变化触发 SWR 重新拉数据。

```
用户操作 → react-hook-form 更新 formState
        → onSubmit: router.push({ pathname, query: {...} }, ..., { shallow: true })
        → URL 变化 → useSWR(query, fetcher) 自动重新请求
        → 渲染新数据
```

**Search 页面的 URL query 参数映射**（`FilterSidebar` 中的 `queryToFilterMap`）：

| URL 参数 | 表单字段 | 说明 |
|---|---|---|
| `probe_cc` | `countryFilter` | 国家代码 |
| `domain` | `domainFilter` | 域名 |
| `input` | `inputFilter` | 完整 URL/input |
| `category_code` | `categoryFilter` | 网站分类 |
| `probe_asn` | `asnFilter` | ASN 号 |
| `test_name` | `testNameFilter` | 测试类型 |
| `since` | `sinceFilter` | 起始日期 |
| `until` | `untilFilter` | 结束日期 |
| `failure` | — | 是否包含失败测试（默认 `false`） |
| `only` | — | `anomalies` / `confirmed` / 空 |

**⚠️ 易踩的坑**：Search 和 MAT 都使用 `react-hook-form` + URL query 模式，但它们的**默认值、支持的参数、fetcher 函数完全不同**：

| 维度 | `/search` | `/chart/mat` |
|---|---|---|
| 默认时间范围 | 最近 30 天 | 最近 30 天 |
| 默认 `failure` | `false` | 无 |
| 默认 `test_name` | 无 | `web_connectivity` |
| 默认 `time_grain` | 无 | `day` |
| SWR key | `router.query` 对象 | URL query 字符串 |
| fetcher | `measurementsFetcher`（自定义 axios） | `MATFetcher`（在 `services/fetchers.js`） |

### 3.4 日期选择器

所有带日期范围的页面使用 `react-day-picker`，包装在 `DateRangePicker` 组件中，提供快速选择预设：Today、LastWeek、LastMonth、LastYear。

---

## 4. 数据请求层

### 4.1 两套 API 基础地址

| 环境变量 | 指向 | 用途 |
|---|---|---|
| `NEXT_PUBLIC_OONI_API` | OONI 主数据 API | 测量数据、聚合数据、国家列表 |
| `NEXT_PUBLIC_USER_FEEDBACK_API` | 用户反馈/事件 API | 用户认证、Incidents、Feedback |

### 4.2 三个 SWR Fetcher（`services/fetchers.js`）

| Fetcher | 输入格式 | 返回值 | 使用场景 |
|---|---|---|---|
| `simpleFetcher` | `url` 或 `[url, params]` | `res.data.results` 或 `res.data.incidents` | Domains、Networks、Findings、RecentMeasurements |
| `MATFetcher` | query 字符串 | `{ data, loadTime, url }` | MAT 图表页 |
| `fetcherWithPreprocessing` | `[url, { params, resultKey, preprocessFn }]` | 经过 `preprocessFn` 处理的数据 | 需要自定义数据转换的场景 |

**⚠️ `simpleFetcher` 的隐患**：它硬编码返回 `res.data.results || res.data.incidents`。如果你新增的 API 端点返回的字段名不是这两个（比如 `res.data.countries`），`simpleFetcher` 会返回 `undefined`，页面表现为「加载完成但没有数据也没有报错」。

### 4.3 Axios 客户端（`lib/api.js`）

- `axios` 实例的 `baseURL` 指向 `NEXT_PUBLIC_USER_FEEDBACK_API`
- `getAPI()` / `postAPI()` 自动从 localStorage 读取 bearer token 注入 `Authorization` header
- `customErrorRetry()`：4xx 错误永不重试，5xx 按 `errorRetryCount` + `errorRetryInterval` 配置重试
- `fetcher()`：供 SWR 使用的通用 fetcher（与 `services/fetchers.js` 中的不同——`lib/api.js` 的 `fetcher` 返回完整 `res.data`，`services/fetchers.js` 的 `simpleFetcher` 只返回 `results`/`incidents` 字段）

**⚠️ 两个 fetcher 容易混淆**：`lib/api.js` 导出的 `fetcher` 和 `services/fetchers.js` 导出的 `simpleFetcher` 名字相似但行为不同。`useFindings` hook 里引入的是 `simpleFetcher`（来自 `services/fetchers.js`），但 Findings 相关的其他调用可能用的是 `lib/api.js` 的 `getAPI`。改一个不影响另一个，但要确认引用来源。

### 4.4 服务端数据获取

| 页面 | 方式 | 特殊处理 |
|---|---|---|
| 首页、国家列表 | `getStaticProps` + ISR 12h | 构建时生成，CDN 缓存 |
| 国家详情 | `getServerSideProps` + `Promise.allSettled` | 并行请求 overview + reports，互不影响 |
| 域名/AS 详情 | `getServerSideProps` | 获取元数据，图表数据客户端 SWR 拉取 |
| 专题页 | `getServerSideProps` → `getThematicData()` | 顺序请求 findings + reports + countries，各自 `.catch()` 兜底 |
| API 路由 | `/api/cloudflare`：LRU 缓存（100 条，1h TTL）代理 Cloudflare Radar | `/api/ioda`：直接代理 IODA |

### 4.5 SWR 全局配置

```javascript
{
  revalidateOnFocus: false,          // 窗口重新聚焦不自动刷新
  dedupingInterval: 10 * 60 * 1000   // 10 分钟内相同 key 的请求去重
}
```

---

## 5. 加载 / 报错 / 空结果状态流转

### 5.1 各页面的加载状态 UI

| 页面/组件 | 加载 UI | 组件 |
|---|---|---|
| Domains / Networks | 骨架屏网格 | `GridLoader`（`react-content-loader` 矩形闪烁） |
| Search 搜索结果 | 行级骨架屏 | `search/Loader`（随机宽度的灰色条） |
| MAT 图表 | 旋转加载器 | `ChartSpinLoader` |
| AS 日历 | 日历骨架屏 | `as/Loader` |
| 首页 Coverage Chart | 图表区域加载器 | `landing/ChartLoader` |
| 全局路由切换 | 顶部进度条 | `NProgress`（在 `_app.tsx` 中配置） |

### 5.2 错误状态处理

| 页面 | 错误 UI | 行为 |
|---|---|---|
| Search | `ErrorBox` — 序列化完整错误信息（JSON + stack trace） | 用户可见详细调试信息 |
| MAT Chart | `NoCharts` — "No data" 消息 + 可选详情 | 不显示图表区域 |
| ThirdPartyDataChart | 纯文字 "Unable to retrieve the data" | 部分数据源失败不影响其他 |
| Country 详情 | 委托 `_error` 页面组件 | 整页错误 |
| Measurement 详情 | `NotFound` — 404 插图 + URL 展示 | 测量不存在时 |

### 5.3 空结果状态

| 页面 | 空结果 UI | 组件 |
|---|---|---|
| 国家列表 | `NoCountriesFound` — 显示搜索词 | `components/countries/NoCountriesFound` |
| Search | `NoResults` — 标题 + 描述文案 | `pages/search.js` 内联组件 |
| AS 详情 | `CallToActionBox` — "No data" 标题 + 文字 | 日历数据为空时 |
| Findings | 纯文字 "No findings available" | — |
| MAT 图表 | `NoCharts` — "No data" 消息 | — |

### 5.4 状态流转图（通用模式）

```
页面挂载
  │
  ├─ 有 SSR/SSG 数据 → 直接渲染 → 客户端 SWR 静默验证
  │
  └─ 纯客户端渲染
      │
      ├─ SWR isLoading=true → 显示对应 Loader 组件
      │
      ├─ SWR error → 显示 ErrorBox / NoCharts / NotFound
      │
      ├─ SWR data 为空数组/空结果 → 显示 NoResults / CallToActionBox
      │
      └─ SWR data 有数据 → 正常渲染列表/图表
```

**⚠️ 隐患**：Search 页面的 `isLoading` 只在首次加载时为 `true`。当用户修改筛选条件提交后，SWR 重新请求时 `isLoading` **不会再次变为 `true`**（SWR 的 `isLoading` 仅在 key 从未返回过数据时为 true）。这意味着重新筛选时如果请求较慢，用户看不到加载指示器——当前代码依赖 `isValidating` 但没有显式处理。

---

## 6. 页面切换后参数保留机制

### 6.1 同页面内保留

所有使用 URL query 作为状态的页面，表单提交都使用 `router.push(href, href, { shallow: true })` 或 `router.replace(href, undefined, { shallow: true })`。`shallow: true` 保证不触发 `getServerSideProps`/`getStaticProps` 重新执行，只更新客户端 URL 和 SWR。

### 6.2 跨页面不保留

**导航链接不会在页面之间传递 query 参数。** 每个页面独立初始化默认值：

| 页面 | 默认时间范围 | 其他默认值 |
|---|---|---|
| `/search` | 最近 30 天 | `failure=false` |
| `/chart/mat` | 最近 30 天 | `test_name=web_connectivity`、`time_grain=day` |
| `/country/[cc]` | 最近 1 个月 | — |
| `/domain/[d]` | 最近 1 个月 | — |
| `/as/[asn]` | 最近 1 个月 | — |
| 专题页 | 最近 30 天 | `probe_cc=CN,IR,RU` |

每个页面在 `useEffect` 中检测 URL 参数是否完整，缺失时用 `router.replace` 填充默认值。例如 Search 页面：

```javascript
useEffect(() => {
  if (router.isReady && !requiredParams.every(key => Object.keys(query).includes(key))) {
    const queryParams = {
      since: dayjs.utc().subtract(30, 'day').format('YYYY-MM-DD'),
      until: dayjs.utc().add(1, 'day').format('YYYY-MM-DD'),
      failure: false,
      ...query,  // 保留已有的 query 参数
    }
    replace({ pathname: '/search', query: queryParams }, undefined, { shallow: true })
  }
}, [router.isReady])
```

### 6.3 Search 页面的分页结果累积

Search 页面有 `accumulatedResults` state 追踪分页结果。当 query 变化时（通过 `JSON.stringify(query)` 对比检测），结果重置。点击「Load More」时追加下一页结果。

```
首次加载 → accumulatedResults = 第1页50条
Load More → accumulatedResults = 第1页50条 + 第2页50条
修改筛选 → query 变化 → accumulatedResults 重置 → 重新请求 → accumulatedResults = 新的第1页
```

**⚠️ 隐患**：`prevQueryRef` 初始化值是字符串 `'{}'`，首次挂载时 `queryKey` 可能也是 `'{}'`（`router.isReady` 之前），所以有一个特殊判断 `prevQueryRef.current !== '{}'` 跳过首次。如果修改了这个初始化逻辑，可能导致首次加载就触发不必要的结果重置。

---

## 7. 相同筛选在不同页面表现不一样的原因

这是维护时最容易困惑的地方。本质原因是**不同页面的筛选运行在完全不同的层**：

### 7.1 三种筛选模式对比

| 维度 | Domains / Networks | Search | MAT / Country / Domain / AS |
|---|---|---|---|
| 筛选位置 | **纯前端**，对 SWR 已缓存的全量数据做 sort/filter | **服务端**，URL query → SWR 请求 OONI API | **服务端**，URL query → SWR 请求聚合 API |
| 状态管理 | `useFilterWithSort` hook（本地 useState） | react-hook-form + URL query | react-hook-form + URL query |
| 筛选速度 | 即时（本地计算） | 网络请求延迟 | 网络请求延迟 |
| URL 是否变化 | **不变** | **变化** | **变化** |
| 刷新页面 | 筛选条件丢失 | 筛选条件保留 | 筛选条件保留 |
| 分享链接 | **无法分享筛选状态** | 可以分享 | 可以分享 |

### 7.2 同一概念（如「国家」）在不同页面的含义

| 页面 | 「国家」是什么 |
|---|---|
| `/countries` | 独立页面，SSR 渲染国家列表卡片，点击进入国家详情 |
| `/search` 的 country-filter | `<select>` 下拉框，选中后 `probe_cc=XX` 写入 URL query |
| `/chart/mat` 的 probe_cc | 表单字段，支持输入多个国家代码 |
| `/domain/[domain]` 的 probe_cc | 日期范围旁的国家筛选，影响该域名在各国的测量数据 |
| 专题页的 probe_cc | 默认值 `CN,IR,RU`，影响图表展示的国家 |

**同一个 `probe_cc` 参数在不同页面传给不同的 API 端点，返回的数据结构和字段都可能不同。**

### 7.3 分类筛选（Category）只在部分页面存在

- Domains 页面：有 `categoryValue` 下拉框（`useFilterWithSort` 的 `initialCategoryValue`）
- Networks 页面：`useFilterWithSort` 实例化时**没有传 `initialCategoryValue`**，所以 `categoryValue` 始终为空字符串，没有分类下拉框
- Search 页面：有 `category_code` 筛选，但是服务端筛选，走 API 参数
- MAT 页面：有 `category_code` 表单字段

---

## 8. 并发请求与旧结果回写覆盖问题

### 8.1 SWR 的内置保护

SWR 的 `dedupingInterval: 10 * 60 * 1000`（10 分钟）防止同一 key 在间隔内重复请求。但**不同 key 的请求之间没有去重或取消机制**。

### 8.2 客户端没有 AbortController

**项目中客户端 SWR 请求不使用 AbortController。** 只有服务端的 `fetch()` 调用（`getCountryOverviewData`、`getReports`）使用了 `AbortSignal.timeout(10000)`。

这意味着：当用户在 Search 页面快速切换筛选条件时，多个 SWR 请求可能并发进行。SWR 内部会用最新的 key 对应的结果，但**旧请求的响应仍然会到达**——只是 SWR 不会用它们来更新 state。

### 8.3 Search 页面的 `prevQueryRef` 保护

Search 页面用 `useRef` 追踪上一次的 queryKey，检测变化时重置 `accumulatedResults`。这是一个轻量级的竞态保护：

```javascript
const queryKey = JSON.stringify(query)
useEffect(() => {
  if (prevQueryRef.current !== '{}' && prevQueryRef.current !== queryKey) {
    setAccumulatedResults([])  // query 变了就清空累积结果
    setNextURL(null)
  }
  prevQueryRef.current = queryKey
}, [queryKey])
```

**⚠️ 潜在风险**：如果 SWR 的旧请求在 query 变化后才返回，`searchData` 的 `useEffect` 会把旧数据写入 `accumulatedResults`：

```javascript
useEffect(() => {
  if (searchData) {
    setAccumulatedResults(searchData.results)  // ← 这里没有判断 searchData 是否对应最新 query
    setNextURL(searchData.next_url)
  }
}, [searchData])
```

实际上 SWR 保证 `searchData` 总是对应最新的 key，所以这个问题在当前代码中**不会发生**——但这依赖 SWR 的内部行为，如果未来换成其他数据获取库（如 React Query），需要手动加 AbortController 或 request ID 比对。

### 8.4 `Promise.allSettled` 的使用

以下场景使用 `Promise.allSettled` 而非 `Promise.all`，保证部分请求失败不影响整体：

- **国家详情页 `getServerSideProps`**：`Promise.allSettled([getCountryOverviewData(), getReports()])` — overview 和 reports 独立处理
- **ThirdPartyDataChart**：`Promise.allSettled([cloudflareAPI, iodaAPI])` — Cloudflare 和 IODA 数据源独立
- **`getThematicData`**：顺序 `await` 但每个都带 `.catch()` 兜底

### 8.5 图表懒加载（IntersectionObserver）

专题页可能有 15+ 个图表，如果同时发起聚合请求会导致性能问题。`ChartIntersectionObserver` 使用 `react-intersection-observer`（`triggerOnce: true`，`rootMargin: -300px`）让图表在滚动进入视口附近时才渲染和请求数据。

**⚠️ 隐患**：`triggerOnce: true` 意味着图表只加载一次。如果用户修改了专题页的全局日期范围，已经加载过的图表**不会自动重新请求**——需要页面刷新或手动处理。

### 8.6 Locale 加载的 `cancelled` 标记

`components/withIntl.js` 中的 `LocaleProvider` 使用了经典的 cleanup pattern：

```javascript
let cancelled = false
const loadMessages = async () => {
  // ...
  if (!cancelled) setMessages(...)
}
return () => { cancelled = true }
```

防止组件卸载后的 locale 消息加载回调更新 state。这是项目中**唯一使用 cancelled 标记的地方**。

---

## 9. 图表与报告卡片

### 9.1 图表库

全部基于 **Nivo**：

| 库 | 用途 |
|---|---|
| `@nivo/line` | 时间序列折线图（ThirdPartyDataChart、首页 CoverageChart） |
| `@nivo/bar` | MAT 柱状图内部使用 |
| `@nivo/calendar` | AS 页面日历热力图 |
| `@nivo/tooltip` | 自定义 tooltip |

### 9.2 核心图表组件

| 组件 | 使用页面 | 数据源 | 说明 |
|---|---|---|---|
| `Chart.js` | Country、Domain、AS、专题页 | SWR + 聚合 API | 渲染 `GridChart`（行级热力图网格） |
| `MATChart.js` | `/chart/mat` | SWR + `MATFetcher` | 支持 3 种模式：默认聚合、observations、analysis |
| `GridChart.js` | 被 Chart.js 使用 | — | >10 行时使用 `VirtualRows` 虚拟化，<10 行直接渲染 |
| `ThirdPartyDataChart.js` | Country、AS 详情页 | `/api/cloudflare` + `/api/ioda` | 多数据源折线图 |
| `VirtualRows.js` | 被 GridChart 使用 | — | `@tanstack/react-virtual` 虚拟化 + 吸顶 X 轴 |

### 9.3 报告卡片 / 结果项

| 组件 | 使用页面 | 说明 |
|---|---|---|
| `GridBox`（`VirtualizedGrid.js`） | Domains、Networks | 虚拟列表卡片：标题、计数、标签、链接 |
| `ResultItem`（`search/ResultsList.js`） | Search | 搜索结果行：国旗、ASN、日期、测试类型、状态颜色（绿=可达、黄=异常、红=封锁、灰=错误） |
| `FindingBoxSmall` | Findings、首页 | 事件/报告小卡片 |
| `CountryBox` | Countries | 国家卡片（国旗 + 测量计数） |

### 9.4 虚拟化列表

Domains 和 Networks 页面使用 `VirtualizedGrid`（基于 `react-virtualized` 的 `WindowScroller` + `Grid`），实现大量卡片的虚拟滚动。每个卡片的高度固定，通过 `GridBox` 组件渲染。

---

## 10. 测试覆盖现状与缺失场景

### 10.1 测试框架

- **Playwright**（仅 E2E 测试）
- **无单元测试**（没有 Jest、Vitest、`*.test.*` 文件、`__tests__` 目录）
- 配置：`playwright.config.ts`，基础 URL `http://localhost:3100`，60s 超时，CI 上 2 次重试，Chromium + Firefox + WebKit 三浏览器并行

### 10.2 已有测试覆盖

| 测试文件 | 覆盖场景 |
|---|---|
| `search.spec.ts` | 默认 50 条结果、筛选变更更新结果、Load More 分页、所有筛选器可用、条件筛选器显隐 |
| `countries.spec.ts` | 首个地区可见、地区导航滚动正确 |
| `country.spec.ts` | 国家页面渲染正确（Canada）、国旗图片可见、URL 大小写兼容（ca→CA、Ca→CA、cA→CA） |
| `mat.spec.ts` | `/experimental/mat` 重定向保留参数、页面加载、Submit 按钮加载图表 |
| `measurement.spec.ts` | 11 种测试类型 × 多种结果状态（OK、异常、封锁、错误）的 hero 颜色/文字/og:description、旧链接重定向、无效测量 404、用户登录流程、反馈提交、嵌入视图语言 |
| `findings.spec.ts` | 管理员 Dashboard 访问、非管理员重定向、编辑页面权限控制 |
| `legacy.spec.ts` | 旧版测量页面展示 |
| `home.spec.ts` | **已跳过**（`test.skip`）— 探索按钮导航 |

### 10.3 缺失的联动场景（建议补充）

#### 高优先级

| 场景 | 为什么重要 | 当前风险 |
|---|---|---|
| **Search 筛选 → 结果 → 点击测量详情 → 浏览器返回** | 验证 URL query 状态在返回后是否恢复 | `shallow: true` + 浏览器历史交互可能丢失筛选 |
| **MAT 日期范围修改后，已加载图表是否更新** | `ChartIntersectionObserver` 用了 `triggerOnce` | 图表可能显示旧数据 |
| **Domains/Networks 搜索+排序+分类组合筛选** | `useFilterWithSort` 三个状态联动的 `useMemo` 依赖数组 | 改了 sort 逻辑可能意外影响 filter |
| **Search Load More 期间修改筛选条件** | `accumulatedResults` + `prevQueryRef` 竞态 | 可能混入旧页数据 |
| **专题页全局日期变更 → 各图表数据刷新** | 多个独立 Chart 组件共享日期 context | 部分图表可能不更新 |

#### 中优先级

| 场景 | 说明 |
|---|---|
| **跨页面参数传递** | 从搜索结果点进国家详情，验证 `probe_cc` 是否正确传入 |
| **嵌入式视图（`isEmbeddedView`）在各页面的表现** | Layout 隐藏导航/页脚，但 SubMenu 可能还在 |
| **4xx 错误不重试 + 5xx 重试的交互** | `customErrorRetry` 在 SWR 的 `onErrorRetry` 中使用 |
| **国际化切换后筛选条件是否保留** | `LocaleProvider` 重新加载 messages 可能触发重新渲染 |
| **`simpleFetcher` 返回 `undefined` 的边界情况** | API 响应格式变化时 |
| **Domains 去重逻辑**（`findIndex` 基于 `domain_name`）| 如果 API 返回完全重复的域名 |

#### 低优先级

| 场景 | 说明 |
|---|---|
| **Bearer token 过期（>12h）后的自动刷新** | `useUser` 每 10 分钟检查一次 |
| **`/api/cloudflare` LRU 缓存命中率** | 100 条上限 + 1h TTL |
| **NProgress 在快速导航时的闪烁** | 路由切换进度条 |
| **首页 `home.spec.ts` 被跳过的用例** | 需要修复或移除 |

---

## 11. 高危改动清单（改之前先对照）

### 改动 `useFilterWithSort`

- [ ] 确认 Domains 和 Networks 两个页面的调用方式差异（Domains 有 `categoryValue`，Networks 没有）
- [ ] 修改返回值名称会同时影响两个页面
- [ ] 增加 URL 同步功能需要考虑：这两个页面的数据是全量客户端筛选，写入 URL 后反而可能导致 SSR 问题

### 改动 `simpleFetcher`

- [ ] 检查所有使用 `simpleFetcher` 的 SWR 调用的 API 端点，确认返回值都在 `results` 或 `incidents` 字段下
- [ ] 如果新增端点返回不同字段名，需要改用 `fetcherWithPreprocessing` 或新增 fetcher

### 改动 `Layout.js` 的吸顶逻辑

- [ ] `navbarSticky` 的路径匹配列表必须与实际的列表页保持同步
- [ ] 新增列表页如果忘记加到 `navbarSticky` 判断中，导航栏不会吸顶
- [ ] `top-[116px]` 等硬编码像素值依赖导航栏高度，改了导航栏 CSS 需要同步

### 改动 Search 页面的 query 处理

- [ ] `queryToFilterMap`（在 `FilterSidebar` 中）和 `queryToParams`（在 `search.js` 中）必须保持一致
- [ ] `requiredParams` 目前只有 `['since', 'until']`——如果新增必填参数，需要更新
- [ ] `prevQueryRef` 的 `'{}'` 初始值不能改

### 改动图表组件

- [ ] `ChartIntersectionObserver` 的 `triggerOnce` 意味着修改全局筛选后已渲染的图表不会自动更新
- [ ] `VirtualRows` 的阈值（>10 行用虚拟化）影响渲染性能
- [ ] `GridChart` 的数据 reshape 逻辑（`prepareDataForGridChart`）与 API 返回格式强耦合

### 改动日期相关逻辑

- [ ] 不同页面的默认时间范围不同（30 天 vs 1 个月），改一个不影响其他
- [ ] `dayjs` 服务在 `services/dayjs.js`，配置了 UTC 模式——如果改时区处理会影响所有日期筛选
- [ ] 日期格式统一为 `YYYY-MM-DD`，由 `dayjs.utc().format('YYYY-MM-DD')` 生成

### 改动认证/用户系统

- [ ] `getBearerToken()` 依赖 `localStorage`，SSR 中不可用
- [ ] Token 自动刷新（每 10 分钟检查，>12h 刷新）在 `useUser` 中实现
- [ ] `registerUser` 的重定向 URL 在开发/测试环境使用 `explorer.test.ooni.org`

---

## 附录 A：关键文件索引

| 文件 | 作用 |
|---|---|
| `components/Layout.js` | 全局布局、导航栏条件行为 |
| `components/SharedStyledComponents.js` | 吸顶组件原语 |
| `components/NavBar.js` | 主导航 + SubMenu |
| `hooks/useFilterWithSort.js` | 客户端筛选 hook |
| `hooks/useFindings.js` | Findings 数据 hook |
| `hooks/useUser.js` | 认证 hook + UserProvider |
| `services/fetchers.js` | SWR fetcher（`simpleFetcher`、`MATFetcher`、`fetcherWithPreprocessing`） |
| `lib/api.js` | Axios 客户端、API 函数、`fetcher`、`customErrorRetry` |
| `pages/search.js` | Search 页面（URL query 驱动 + accumulatedResults） |
| `pages/domains.js` | Domains 页面（useFilterWithSort + VirtualizedGrid） |
| `pages/networks.js` | Networks 页面（useFilterWithSort + VirtualizedGrid） |
| `components/search/FilterSidebar.js` | Search 筛选表单 + `queryToFilterMap` |
| `components/aggregation/mat/MATContext.js` | MAT 状态管理（useReducer） |
| `components/aggregation/mat/MATChart.js` | MAT 图表渲染 |
| `components/ChartIntersectionObserver.js` | 图表懒加载 |
| `components/withIntl.js` | LocaleProvider + cancelled 标记 |

## 附录 B：环境变量

| 变量 | 用途 |
|---|---|
| `NEXT_PUBLIC_OONI_API` | OONI 主数据 API 基础地址 |
| `NEXT_PUBLIC_USER_FEEDBACK_API` | 用户反馈 API 基础地址 |
| `NEXT_PUBLIC_IS_TEST_ENV` | 测试环境标识（Playwright 中使用） |
