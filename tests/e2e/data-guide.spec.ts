import { test, expect, Page } from '@playwright/test'

/**
 * DataGuide Panel E2E tests.
 *
 * Verifies that the DataGuidePanel component renders correctly on every
 * page type that integrates it, and that expand/collapse behavior works.
 */

/** Reusable CORS passthrough — matches the pattern in other spec files. */
async function enableApiPassthrough(page: Page) {
  await page.route('**/api/**', async (route) => {
    const request = route.request()

    if (request.method() === 'OPTIONS') {
      await route.fulfill({
        status: 200,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Access-Control-Max-Age': '86400',
        },
      })
      return
    }

    const response = await route.fetch()
    const body = await response.body()

    await route.fulfill({
      status: response.status(),
      headers: {
        ...response.headers(),
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body,
    })
  })
}

const pageTypes = [
  { name: 'Landing', url: '/' },
  { name: 'Search', url: '/search' },
  {
    name: 'MAT',
    url: '/chart/mat?test_name=web_connectivity&since=2022-03-01&until=2022-03-04&axis_x=measurement_start_day&time_grain=day',
  },
  { name: 'Country', url: '/country/CA' },
  { name: 'Network', url: '/as/AS13335' },
  { name: 'Domain', url: '/domain/twitter.com' },
  { name: 'Thematic (Social Media)', url: '/social-media' },
  { name: 'Findings', url: '/findings' },
  { name: 'Countries', url: '/countries' },
  { name: 'Networks', url: '/networks' },
  { name: 'Domains', url: '/domains' },
]

test.describe('DataGuide Panel', () => {
  // Parameterized rendering test — verifies panel title is visible on each page type
  for (const { name, url } of pageTypes) {
    test(`renders DataGuidePanel on ${name} page`, async ({ page }) => {
      await enableApiPassthrough(page)

      await page.goto(url)
      await page.waitForLoadState('networkidle')

      const panelTitle = page.getByTestId('dataguide-panel-title')
      await expect(panelTitle).toBeVisible()
      await expect(panelTitle).toContainText('Data Interpretation Guide')
    })
  }

  test('panel starts collapsed, expands on click, shows content', async ({
    page,
  }) => {
    await enableApiPassthrough(page)

    await page.goto('/search')
    await page.waitForLoadState('networkidle')

    // Panel starts collapsed — section content should NOT be visible
    const overviewSection = page.getByTestId('dataguide-section-overview')
    await expect(overviewSection).not.toBeVisible()

    // Click the panel title to expand
    const panelTitle = page.getByTestId('dataguide-panel-title')
    await panelTitle.click()

    // Overview section should now be visible with meaningful content
    await expect(overviewSection).toBeVisible()
    const overviewText = await overviewSection.textContent()
    expect(overviewText!.length).toBeGreaterThan(20)
  })

  test('panel collapses when clicked again', async ({ page }) => {
    await enableApiPassthrough(page)

    await page.goto('/search')
    await page.waitForLoadState('networkidle')

    const panelTitle = page.getByTestId('dataguide-panel-title')
    const overviewSection = page.getByTestId('dataguide-section-overview')

    // Expand
    await panelTitle.click()
    await expect(overviewSection).toBeVisible()

    // Collapse
    await panelTitle.click()
    await expect(overviewSection).not.toBeVisible()
  })

  test('MAT page has both DataGuide panel and existing Help panel', async ({
    page,
  }) => {
    await enableApiPassthrough(page)

    await page.goto(
      '/chart/mat?test_name=web_connectivity&since=2022-03-01&until=2022-03-04&axis_x=measurement_start_day&time_grain=day',
    )
    await page.waitForLoadState('networkidle')

    // DataGuide panel should exist
    const dataGuidePanel = page.getByTestId('dataguide-panel-title')
    await expect(dataGuidePanel).toBeVisible()

    // Existing Help panel should also exist
    const helpTitle = page.getByText('Help', { exact: true })
    await expect(helpTitle).toBeVisible()
  })

  test('Key Concepts section renders when concepts prop is provided', async ({
    page,
  }) => {
    await enableApiPassthrough(page)

    await page.goto('/search')
    await page.waitForLoadState('networkidle')

    // Expand the panel
    const panelTitle = page.getByTestId('dataguide-panel-title')
    await panelTitle.click()

    // Key Concepts section should be visible (Search page has concepts prop)
    const conceptsSection = page.getByTestId('dataguide-concepts')
    await expect(conceptsSection).toBeVisible()

    // At least one concept should render
    const firstConcept = page.getByTestId('dataguide-concept-confirmed')
    await expect(firstConcept).toBeVisible()
  })
})
