import { expect, test } from './fixtures.js'

const PHASES = ['Find the bottleneck', 'Build the first unit', 'Run a pilot', 'Build the company']

test.beforeEach(async ({ page }) => {
  await page.goto('/offer/')
})

test('the 16 weeks show four phases under a 16-week ruler', async ({ page }) => {
  const weeks = page.locator('#weeks')
  await expect(weeks.locator('.ruler-weeks li')).toHaveCount(16)
  const phases = weeks.getByRole('heading', { level: 3 })
  await expect(phases).toHaveCount(4)
  for (const [i, name] of PHASES.entries()) {
    await expect(phases.nth(i)).toContainText(name)
    await expect(weeks.locator('.phase').nth(i).locator('p')).toBeVisible()
  }
})

test('FAQ answers toggle with a click', async ({ page }) => {
  const items = page.locator('#faq details')
  await expect(items).toHaveCount(3)
  for (const item of await items.all()) {
    const summary = item.locator('summary')
    const answer = item.locator('p')
    await expect(answer).toBeHidden()
    await summary.click()
    await expect(item).toHaveAttribute('open', '')
    await expect(answer).toBeVisible()
    await summary.click()
    await expect(item).not.toHaveAttribute('open')
    await expect(answer).toBeHidden()
  }
})

test('FAQ answers toggle from the keyboard', async ({ page }) => {
  for (const item of await page.locator('#faq details').all()) {
    const answer = item.locator('p')
    await item.locator('summary').focus()
    await page.keyboard.press('Enter')
    await expect(answer).toBeVisible()
    await page.keyboard.press('Space')
    await expect(answer).toBeHidden()
  }
})

test('the terms table has a header for every row', async ({ page }) => {
  const table = page.getByRole('table', { name: 'Terms' })
  await expect(table).toBeVisible()
  const rows = table.getByRole('row')
  await expect(rows).toHaveCount(6)
  for (const row of await rows.all()) {
    await expect(row.locator('th[scope="row"]')).toHaveCount(1)
    await expect(row.getByRole('rowheader')).not.toBeEmpty()
    await expect(row.getByRole('cell')).toHaveCount(1)
  }
})
