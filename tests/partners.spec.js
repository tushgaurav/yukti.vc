import { expect, test } from './fixtures.js'

const TOTAL = 22
const CATEGORIES = [
  { key: 'compute', label: 'Models & compute' },
  { key: 'hardware', label: 'Robot hardware' },
  { key: 'software', label: 'Simulation & software' },
  { key: 'make', label: 'Make & ship' },
  { key: 'services', label: 'Company services' },
]
const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const rows = page => page.locator('.perk-list > li')
const visibleRows = page => page.locator('.perk-list > li:visible')
const categoryRows = (page, key) => page.locator(`.perk-list > li[data-category="${key}"]`)
const chipGroup = page => page.getByRole('group', { name: 'Filter perks by category' })
const chip = (page, label) => chipGroup(page).getByRole('button', { name: new RegExp(`^${escape(label)}\\b`) })
const filterStatus = page => page.locator('.perk-filter').getByRole('status')

// The first shown row sits in the viewport, below the sticky header and
// filter bar rather than underneath them.
async function expectFirstRowBelowBars(page) {
  const first = visibleRows(page).first()
  await expect(first).toBeInViewport()
  const { rowTop, barsBottom } = await page.evaluate(() => ({
    rowTop: document.querySelector('.perk-list > li:not([hidden])').getBoundingClientRect().top,
    barsBottom: Math.max(
      document.querySelector('.topbar').getBoundingClientRect().bottom,
      document.querySelector('.perk-filter').getBoundingClientRect().bottom,
    ),
  }))
  expect(rowTop).toBeGreaterThanOrEqual(barsBottom - 1)
}

for (const viewport of [{ width: 1280, height: 800 }, { width: 375, height: 812 }]) {
  test.describe(`at ${viewport.width}px`, () => {
    test.use({ viewport })

    test.describe('with JavaScript', () => {
      test.beforeEach(async ({ page }) => {
        await page.goto('/partners/')
      })

      test('chips show, All is pressed and every perk is listed', async ({ page }) => {
        await expect(chipGroup(page)).toBeVisible()
        await expect(chipGroup(page).getByRole('button')).toHaveCount(CATEGORIES.length + 1)
        await expect(chip(page, 'All')).toBeVisible()
        await expect(chip(page, 'All')).toHaveAttribute('aria-pressed', 'true')
        for (const { label } of CATEGORIES) await expect(chip(page, label)).toHaveAttribute('aria-pressed', 'false')
        await expect(filterStatus(page)).toHaveText(`Showing ${TOTAL} of ${TOTAL} perks`)
        await expect(rows(page)).toHaveCount(TOTAL)
        await expect(visibleRows(page)).toHaveCount(TOTAL)
      })

      test('chip counts equal the rows in each category', async ({ page }) => {
        await expect(chip(page, 'All').locator('.n')).toHaveText(`${TOTAL} perks`)
        await expect(chip(page, 'All')).toHaveAccessibleName(`All ${TOTAL} perks`)
        let sum = 0
        for (const { key, label } of CATEGORIES) {
          const count = await categoryRows(page, key).count()
          expect(count, key).toBeGreaterThan(0)
          sum += count
          await expect(chip(page, label).locator('.n')).toHaveText(`${count} perks`)
          await expect(chip(page, label)).toHaveAccessibleName(`${label} ${count} perks`)
        }
        expect(sum).toBe(TOTAL)
      })

      test('each category chip shows only its rows and updates pressed state and status', async ({ page }) => {
        for (const { key, label } of CATEGORIES) {
          const expected = await categoryRows(page, key).count()
          await chip(page, label).click()

          await expect(chip(page, label)).toHaveAttribute('aria-pressed', 'true')
          const pressed = chipGroup(page).locator('[aria-pressed="true"]')
          await expect(pressed).toHaveCount(1)
          await expect(pressed).toHaveAttribute('data-filter', key)

          await expect(visibleRows(page)).toHaveCount(expected)
          await expect(page.locator(`.perk-list > li:visible:not([data-category="${key}"])`)).toHaveCount(0)
          for (const row of await visibleRows(page).all()) {
            await expect(row.locator('.perk-cat')).toHaveText(label)
          }
          await expect(filterStatus(page)).toHaveText(`Showing ${expected} of ${TOTAL} perks`)
          await expect(chip(page, label).locator('.n')).toHaveText(`${expected} perks`)
        }

        await chip(page, 'All').click()
        await expect(chip(page, 'All')).toHaveAttribute('aria-pressed', 'true')
        await expect(visibleRows(page)).toHaveCount(TOTAL)
        await expect(filterStatus(page)).toHaveText(`Showing ${TOTAL} of ${TOTAL} perks`)
      })

      test('filtering from deep in the list brings the first match up under the sticky bars', async ({ page }) => {
        await rows(page).nth(TOTAL - 3).scrollIntoViewIfNeeded()
        await expect(rows(page).first()).not.toBeInViewport()
        await chip(page, 'Models & compute').click()
        await expect(filterStatus(page)).toHaveText(`Showing 4 of ${TOTAL} perks`)
        await expectFirstRowBelowBars(page)
      })

      test('chips work from the keyboard', async ({ page }) => {
        const hardware = chip(page, 'Robot hardware')
        await hardware.focus()
        await page.keyboard.press('Space')
        await expect(hardware).toHaveAttribute('aria-pressed', 'true')
        await expect(chip(page, 'All')).toHaveAttribute('aria-pressed', 'false')
        await expect(filterStatus(page)).toHaveText(`Showing 5 of ${TOTAL} perks`)

        await chip(page, 'All').focus()
        await page.keyboard.press('Enter')
        await expect(chip(page, 'All')).toHaveAttribute('aria-pressed', 'true')
        await expect(filterStatus(page)).toHaveText(`Showing ${TOTAL} of ${TOTAL} perks`)
      })

      test('a perk row expands with the keyboard to show its detail and claim line', async ({ page }) => {
        await chip(page, 'Company services').click()
        const row = visibleRows(page).first()
        const details = row.locator('details')
        const detail = row.locator('.perk-body > p:not(.perk-claim)')
        const claim = row.locator('.perk-claim')

        await expect(detail).toBeHidden()
        await row.locator('summary').focus()
        await page.keyboard.press('Enter')
        await expect(details).toHaveAttribute('open', '')
        await expect(detail).toBeVisible()
        await expect(detail).not.toBeEmpty()
        await expect(claim).toBeVisible()
        await expect(claim).toContainText('How to claim')

        await page.keyboard.press('Space')
        await expect(details).not.toHaveAttribute('open')
        await expect(claim).toBeHidden()
      })
    })

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false })

      test('all perks are listed and the filter chips stay hidden', async ({ page }) => {
        await page.goto('/partners/')
        await expect(rows(page)).toHaveCount(TOTAL)
        await expect(visibleRows(page)).toHaveCount(TOTAL)
        await expect(page.locator('.perk-filter')).toBeHidden()
        await expect(chipGroup(page)).toBeHidden()
        const buttons = page.locator('.perk-filter button')
        await expect(buttons).toHaveCount(CATEGORIES.length + 1)
        for (const button of await buttons.all()) await expect(button).toBeHidden()

        // Rows still expand natively.
        const row = rows(page).first()
        await row.locator('summary').click()
        await expect(row.locator('.perk-claim')).toBeVisible()
      })
    })
  })
}

test('every perk has a name, a detail and a claim line', async ({ page }) => {
  await page.goto('/partners/')
  for (const row of await rows(page).all()) {
    await expect(row.locator('.perk-name')).not.toBeEmpty()
    await expect(row.locator('.perk-body > p:not(.perk-claim)')).toHaveCount(1)
    await expect(row.locator('.perk-claim')).toContainText(/How to claim\s+\S/)
  }
})

// Product bug: the root's scroll-padding-top only reserves the header
// (var(--head)), not the sticky .perk-filter bar below it. Moving focus up the
// perk list with Shift+Tab scrolls each focused <summary> to just under the
// header, where the filter bar covers it completely (WCAG 2.4.11 Focus Not
// Obscured). Seen at 1024 and 1280px in Chromium and WebKit. Remove fixme once
// the scroll padding (or a scroll-margin on the rows) accounts for the bar.
test.fixme('keyboard focus moving up the perk list is never hidden behind the sticky filter bar', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/partners/')
  const summaries = page.locator('.perk-list summary')
  await summaries.last().focus()
  // WebKit on macOS needs Option to tab through every control.
  const back = browserName === 'webkit' ? 'Shift+Alt+Tab' : 'Shift+Tab'
  for (let i = TOTAL - 2; i >= 0; i--) {
    await page.keyboard.press(back)
    const summary = summaries.nth(i)
    await expect(summary).toBeFocused()
    const { top, barsBottom } = await summary.evaluate(el => ({
      top: el.getBoundingClientRect().top,
      barsBottom: Math.max(
        document.querySelector('.topbar').getBoundingClientRect().bottom,
        document.querySelector('.perk-filter').getBoundingClientRect().bottom,
      ),
    }))
    expect.soft(top, `perk ${i + 1} top vs sticky bars`).toBeGreaterThanOrEqual(barsBottom - 1)
  }
})
