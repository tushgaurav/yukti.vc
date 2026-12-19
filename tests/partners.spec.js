import { expect, test } from './fixtures.js'

test.beforeEach(async ({ page }) => {
  await page.goto('/partners/')
})

test('the perk list shows eight perks, each with a value, a partner and a line', async ({ page }) => {
  const perks = page.locator('#perks .perk-list > li')
  await expect(perks).toHaveCount(8)
  for (const perk of await perks.all()) {
    for (const part of ['.perk-value', '.perk-name', '.perk-line']) {
      await expect(perk.locator(part)).not.toBeEmpty()
    }
  }
})

for (const viewport of [{ width: 1280, height: 800 }, { width: 375, height: 812 }]) {
  test(`"See the perks" lands on the list below the header at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.getByRole('main').getByRole('link', { name: 'See the perks' }).click()
    await expect(page).toHaveURL(/#perks$/)
    const heading = page.getByRole('heading', { name: 'The perks' })
    await expect(heading).toBeInViewport()
    const headerBottom = await page.getByRole('banner').evaluate(el => el.getBoundingClientRect().bottom)
    expect(await heading.evaluate(el => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(headerBottom)
  })
}

test('both partner buttons open the partner prompt', async ({ page }) => {
  const buttons = page.getByRole('main').getByRole('link', { name: 'Partner with us' })
  await expect(buttons).toHaveCount(2)
  for (const button of await buttons.all()) {
    await button.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('heading')).toHaveText('Partner with us')
    await dialog.getByRole('button', { name: 'Close' }).click()
    await expect(dialog).toBeHidden()
  }
})
