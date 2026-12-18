import { PAGES, expect, test } from './fixtures.js'

const NAV_TARGETS = [
  { name: 'About', path: '/about/' },
  { name: 'What we offer', path: '/offer/' },
  { name: 'Partners', path: '/partners/' },
]

test.describe('desktop', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('header nav links go to their pages', async ({ page }) => {
    for (const { path: start } of PAGES) {
      for (const { name, path } of NAV_TARGETS) {
        await page.goto(start)
        const mainNav = page.getByRole('navigation', { name: 'Main' })
        await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden()
        await mainNav.getByRole('link', { name }).click()
        await expect(page).toHaveURL(path)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        await expect(mainNav.getByRole('link', { name })).toHaveAttribute('aria-current', 'page')
      }
    }
  })

  test('brand link returns to the home page', async ({ page }) => {
    await page.goto('/partners/')
    await page.getByRole('banner').getByRole('link', { name: /Yukti Ventures/ }).click()
    await expect(page).toHaveURL('/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Yukti Ventures')
  })

  test('home page links to the offer, partners and team, and those targets exist', async ({ page }) => {
    await page.goto('/')
    const main = page.getByRole('main')
    for (const href of ['/offer/', '/partners/', '/about/#team']) {
      await expect(main.locator(`a[href="${href}"]`).first()).toBeVisible()
    }

    await main.getByRole('link', { name: 'See the full offer and terms' }).click()
    await expect(page).toHaveURL('/offer/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('16 weeks')

    await page.goto('/')
    await main.getByRole('link', { name: 'See the perks' }).click()
    await expect(page).toHaveURL('/partners/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Partners and perks')

    await page.goto('/')
    await main.getByRole('link', { name: 'Meet the whole studio' }).click()
    await expect(page).toHaveURL('/about/#team')
    const teamHeading = page.locator('#team').getByRole('heading', { name: 'The people you’ll work with' })
    await expect(teamHeading).toBeInViewport()
    // The sticky header must not cover the section heading.
    const headerBottom = await page.getByRole('banner').evaluate(el => el.getBoundingClientRect().bottom)
    const headingTop = await teamHeading.evaluate(el => el.getBoundingClientRect().top)
    expect(headingTop).toBeGreaterThanOrEqual(headerBottom)
    // Landing part-way down the page still draws the header rule.
    await expect(page.getByRole('banner')).toHaveClass(/\bscrolled\b/)
  })

  test('every internal link and in-page anchor on every page resolves', async ({ page }) => {
    const needed = new Map()
    for (const { path } of PAGES) {
      await page.goto(path)
      const hrefs = await page.locator('a[href]').evaluateAll(links => links.map(a => a.href))
      for (const href of hrefs) {
        const url = new URL(href)
        if (url.origin !== new URL(page.url()).origin) continue
        const ids = needed.get(url.pathname) ?? new Set()
        if (url.hash) ids.add(decodeURIComponent(url.hash.slice(1)))
        needed.set(url.pathname, ids)
      }
    }
    expect([...needed.keys()].sort()).toEqual(PAGES.map(p => p.path).sort())
    for (const [path, ids] of needed) {
      // Fetch outside the page cache: WebKit answers a revisit with a 304.
      expect((await page.request.get(path)).status(), path).toBe(200)
      await page.goto(path)
      for (const id of ids) {
        await expect(page.locator(`[id="${id}"]`), `${path}#${id}`).toHaveCount(1)
      }
    }
  })

  test('header gains a rule once the page scrolls', async ({ page }) => {
    await page.goto('/about/')
    const header = page.getByRole('banner')
    await expect(header).not.toHaveClass(/\bscrolled\b/)
    await page.mouse.wheel(0, 600)
    await expect(header).toHaveClass(/\bscrolled\b/)
    await page.evaluate(() => scrollTo(0, 0))
    await expect(header).not.toHaveClass(/\bscrolled\b/)
  })

  test('back to top returns to the h1', async ({ page }) => {
    await page.goto('/offer/')
    const h1 = page.getByRole('heading', { level: 1 })
    await page.getByRole('link', { name: 'Back to top' }).click()
    await expect(h1).toBeInViewport()
  })

  test('skip link is the first tab stop and moves to main', async ({ page, browserName }) => {
    await page.goto('/about/')
    // WebKit on macOS only tabs to links with Option held.
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
    const skip = page.getByRole('link', { name: 'Skip to content' })
    await expect(skip).toBeFocused()
    await expect(skip).toBeInViewport()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL('/about/#main')
  })
})

test.describe('mobile menu at 375px', () => {
  test.use({ viewport: { width: 375, height: 812 } })

  test('opens with Enter, focuses the first link, and Escape returns focus', async ({ page }) => {
    await page.goto('/')
    const menu = page.getByRole('button', { name: 'Menu' })
    const navigation = page.locator('#navigation')
    await expect(menu).toBeVisible()
    await expect(menu).toHaveAttribute('aria-expanded', 'false')
    await expect(navigation).toBeHidden()

    await menu.focus()
    await page.keyboard.press('Enter')
    await expect(menu).toHaveAttribute('aria-expanded', 'true')
    const mainNav = page.getByRole('navigation', { name: 'Main' })
    await expect(mainNav).toBeVisible()
    await expect(mainNav.getByRole('link').first()).toBeFocused()
    await expect(mainNav.getByRole('link').first()).toHaveText('About')

    await page.keyboard.press('Escape')
    await expect(menu).toHaveAttribute('aria-expanded', 'false')
    await expect(navigation).toBeHidden()
    await expect(menu).toBeFocused()
  })

  test('closes when focus or a click leaves it', async ({ page }) => {
    await page.goto('/offer/')
    const menu = page.getByRole('button', { name: 'Menu' })
    const navigation = page.locator('#navigation')

    await menu.click()
    await expect(navigation).toBeVisible()
    // Click near the bottom of the viewport, well below the open panel.
    const box = await navigation.boundingBox()
    expect(box.y + box.height).toBeLessThan(760)
    await page.mouse.click(187, 790)
    await expect(navigation).toBeHidden()
    await expect(menu).toHaveAttribute('aria-expanded', 'false')

    await menu.focus()
    await page.keyboard.press('Enter')
    await expect(navigation).toBeVisible()
    await page.getByRole('main').getByRole('link').first().focus()
    await expect(navigation).toBeHidden()
    await expect(menu).toHaveAttribute('aria-expanded', 'false')
  })

  for (const { name, path } of NAV_TARGETS) {
    test(`clicking ${name} in the menu navigates`, async ({ page }) => {
      await page.goto('/')
      const menu = page.getByRole('button', { name: 'Menu' })
      await menu.click()
      await expect(menu).toHaveAttribute('aria-expanded', 'true')
      await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click()
      await expect(page).toHaveURL(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false')
      await expect(page.locator('#navigation')).toBeHidden()
    })
  }
})
