import { expect, test } from './fixtures.js'

test.beforeEach(async ({ page }) => {
  await page.goto('/offer/')
})

test('FAQ answers toggle with a click', async ({ page }) => {
  const items = page.locator('#faq details')
  await expect(items).toHaveCount(8)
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

test('the term sheet table has column and row headers', async ({ page }) => {
  const table = page.getByRole('table', { name: 'Sample terms' })
  await expect(table).toBeVisible()
  await expect(table.getByRole('columnheader')).toHaveText(['Term', 'Value', 'In plain English'])
  await expect(table.locator('thead th[scope="col"]')).toHaveCount(3)
  const rows = table.locator('tbody tr')
  await expect(rows).toHaveCount(9)
  for (const row of await rows.all()) {
    await expect(row.locator('th[scope="row"]')).toHaveCount(1)
    await expect(row.getByRole('rowheader')).not.toBeEmpty()
    await expect(row.getByRole('cell')).toHaveCount(2)
  }
})
