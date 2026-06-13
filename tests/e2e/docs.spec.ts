import { expect, test } from '@playwright/test'

const PATH = '/docs/reading-the-data'

// These ids must mirror the menu[].id values in data/reading-the-data.json, which are generated
// from scripts/docs-spec.cjs. If a page type is added/removed in the spec, update this list.
const SECTION_IDS = [
  'search',
  'mat',
  'country',
  'network',
  'domain',
  'thematic',
  'measurement',
  'index',
]

test.describe('Reading the data docs page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PATH)
  })

  test('renders the title and a sub-menu anchor + section per page type', async ({ page }) => {
    await expect(
      page.getByRole('heading', { level: 1, name: /Reading the data/ }),
    ).toBeVisible()

    for (const id of SECTION_IDS) {
      // the sticky sub-menu link (unique href, not the global nav)
      await expect(page.locator(`a[href="#${id}"]`)).toBeVisible()
      // the generated <h2 id="..."> the link jumps to (also proves anchors survived rendering)
      await expect(page.locator(`h2#${id}`)).toBeVisible()
    }
  })

  test('explains the browse/share/reopen behaviour, not just features', async ({ page }) => {
    await expect(
      page.getByText(/web address \(URL\) captures the current view/i),
    ).toBeVisible()
    // every page type documents how a shared link reopens the view
    await expect(page.getByText(/Sharing and reopening a link/i).first()).toBeVisible()
  })

  test('surfaces the real filter and axis keys from the spec', async ({ page }) => {
    for (const key of ['probe_cc', 'category_code', 'axis_x', 'time_grain']) {
      await expect(page.getByText(key).first()).toBeVisible()
    }
  })
})
