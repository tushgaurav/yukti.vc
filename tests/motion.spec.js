import { expect, test } from './fixtures.js'

const MARQUEES = [
  { path: '/', marquee: '.perks-teaser .marquee' },
  { path: '/partners/', marquee: '.p-strip.marquee' },
]

for (const { path, marquee } of MARQUEES) {
  test.describe(`marquee on ${path}`, () => {
    test('is still with reduced motion (config default)', async ({ page }) => {
      await page.goto(path)
      const tracks = page.locator(`${marquee} > ul`)
      await expect(tracks).toHaveCount(2)
      for (const track of await tracks.all()) {
        await expect(track).toHaveCSS('animation-name', 'none')
        expect(await track.evaluate(el => el.getAnimations().length)).toBe(0)
      }
      // Nothing moves, so there is nothing to pause.
      await expect(page.locator(`${marquee} .marquee-toggle`)).toBeHidden()
    })

    test('reads the names once', async ({ page }) => {
      await page.goto(path)
      await expect(page.locator(marquee)).not.toHaveAttribute('aria-hidden', /.*/)
      await expect(page.locator(`${marquee} > ul[aria-label="Sample partners"]`)).toHaveCount(1)
      await expect(page.locator(`${marquee} > ul[aria-hidden="true"]`)).toHaveCount(1)
    })

    test.describe('with no motion preference', () => {
      test.use({ reducedMotion: 'no-preference' })

      test('runs, and pauses on hover', async ({ page }) => {
        await page.goto(path)
        const tracks = page.locator(`${marquee} > ul`)
        for (const track of await tracks.all()) {
          await expect(track).toHaveCSS('animation-name', 'marquee')
          await expect(track).toHaveCSS('animation-play-state', 'running')
          await expect.poll(() => track.evaluate(el => el.getAnimations().map(a => a.playState))).toEqual(['running'])
        }
        const first = tracks.first()
        const start = await first.evaluate(el => getComputedStyle(el).transform)
        await expect.poll(() => first.evaluate(el => getComputedStyle(el).transform)).not.toBe(start)

        await page.locator(marquee).hover()
        await expect(first).toHaveCSS('animation-play-state', 'paused')
      })

      test('has a pause button that stops it without hover (WCAG 2.2.2)', async ({ page }) => {
        await page.goto(path)
        const toggle = page.getByRole('button', { name: 'Pause scrolling names' })
        await expect(toggle).toBeVisible()
        await expect(toggle).toHaveAttribute('aria-pressed', 'false')
        await toggle.focus()
        await page.keyboard.press('Enter')
        await expect(toggle).toHaveAttribute('aria-pressed', 'true')
        await page.mouse.move(0, 0)
        const first = page.locator(`${marquee} > ul`).first()
        await expect(first).toHaveCSS('animation-play-state', 'paused')
        await page.keyboard.press('Enter')
        await expect(toggle).toHaveAttribute('aria-pressed', 'false')
        await expect(first).toHaveCSS('animation-play-state', 'running')
      })
    })
  })
}

test('switching the preference at runtime stops the marquee', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const track = page.locator('.perks-teaser .marquee > ul').first()
  await expect(track).toHaveCSS('animation-name', 'marquee')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(track).toHaveCSS('animation-name', 'none')
})
