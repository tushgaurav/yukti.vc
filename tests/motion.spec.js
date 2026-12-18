import { expect, test } from './fixtures.js'

const MARQUEES = [
  { path: '/', marquee: '.perks-teaser .marquee' },
  { path: '/partners/', marquee: '.p-strip.marquee' },
]

for (const { path, marquee } of MARQUEES) {
  test.describe(`marquee on ${path}`, () => {
    test('is still with reduced motion (config default)', async ({ page }) => {
      await page.goto(path)
      const tracks = page.locator(`${marquee} > *`)
      await expect(tracks).toHaveCount(2)
      for (const track of await tracks.all()) {
        await expect(track).toHaveCSS('animation-name', 'none')
        expect(await track.evaluate(el => el.getAnimations().length)).toBe(0)
      }
    })

    test.describe('with no motion preference', () => {
      test.use({ reducedMotion: 'no-preference' })

      test('runs, and pauses on hover', async ({ page }) => {
        await page.goto(path)
        const tracks = page.locator(`${marquee} > *`)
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
    })
  })
}

test('switching the preference at runtime stops the marquee', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const track = page.locator('.perks-teaser .marquee > *').first()
  await expect(track).toHaveCSS('animation-name', 'marquee')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(track).toHaveCSS('animation-name', 'none')
})
