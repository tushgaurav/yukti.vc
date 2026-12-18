import { PAGES, expect, fontsReady, loadAllImages, test } from './fixtures.js'

const WIDTHS = [320, 390, 768, 1024, 1440, 1920]
const NOTICE = 'Team profiles, terms, timings, facilities, milestones and partners on this site are samples.'

for (const { path, nav, footer } of PAGES) {
  test.describe(`page ${path}`, () => {
    test('loads without errors and has exactly one h1', async ({ page, pageErrors }) => {
      const response = await page.goto(path)
      expect(response.status()).toBe(200)
      await expect(page).toHaveTitle(/Yukti Ventures/)
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
      await expect(page.locator('h1')).toHaveCount(1)
      await loadAllImages(page)
      await fontsReady(page)
      expect(pageErrors).toEqual([])
    })

    test('has no horizontal overflow from 320 to 1920px', async ({ page }) => {
      await page.goto(path)
      await loadAllImages(page)
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 })
        await fontsReady(page)
        const overflow = await page.evaluate(() => {
          const root = document.documentElement
          const limit = root.clientWidth
          if (root.scrollWidth <= limit) return null
          // Name the outermost elements that stick out past the right edge
          // and are not inside a clipping container, to make failures readable.
          const clipped = el => {
            for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
              if (getComputedStyle(p).overflowX !== 'visible') return true
            }
            return false
          }
          const wide = [...document.body.querySelectorAll('*')]
            .filter(el => el.getBoundingClientRect().right > limit + 0.5 && !clipped(el))
          const name = el => el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '') +
            (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).join('.') : '')
          return {
            scrollWidth: root.scrollWidth,
            clientWidth: limit,
            elements: wide.filter(el => !wide.includes(el.parentElement)).slice(0, 5).map(name),
          }
        })
        expect.soft(overflow, `horizontal overflow at ${width}px`).toBeNull()
      }
    })

    test('header items stay inside the viewport and do not overlap', async ({ page }) => {
      await page.goto(path)
      // The listed widths plus both sides of the 800px and 1020px breakpoints.
      for (const width of [...new Set([...WIDTHS, 800, 801, 1020, 1021])].sort((a, b) => a - b)) {
        await page.setViewportSize({ width, height: 900 })
        await fontsReady(page)
        const problems = await page.evaluate(() => {
          const header = document.querySelector('.topbar')
          const limit = document.documentElement.clientWidth
          const boxes = Object.entries({ brand: '.brand', nav: 'nav', contact: '.secondary', menu: '.menu' })
            .map(([name, selector]) => [name, header.querySelector(selector).getBoundingClientRect()])
            .filter(([, box]) => box.width > 0 && box.height > 0)
          const found = []
          for (const [name, box] of boxes) {
            if (box.left < -0.5 || box.right > limit + 0.5) found.push(`${name} outside viewport`)
          }
          for (let i = 0; i < boxes.length; i++) {
            for (let j = i + 1; j < boxes.length; j++) {
              const [a, boxA] = boxes[i]
              const [b, boxB] = boxes[j]
              if (boxA.left < boxB.right - 0.5 && boxB.left < boxA.right - 0.5 &&
                  boxA.top < boxB.bottom - 0.5 && boxB.top < boxA.bottom - 0.5) found.push(`${a} overlaps ${b}`)
            }
          }
          return found
        })
        expect.soft(problems, `header at ${width}px`).toEqual([])
      }
    })

    test('header nav marks the current page', async ({ page }) => {
      await page.goto(path)
      const mainNav = page.getByRole('navigation', { name: 'Main' })
      await expect(mainNav.getByRole('link')).toHaveText(['About', 'What we offer', 'Partners'])
      const current = mainNav.locator('[aria-current]')
      if (nav) {
        await expect(current).toHaveCount(1)
        await expect(current).toHaveAttribute('aria-current', 'page')
        await expect(current).toHaveText(nav)
        await expect(current).toHaveAttribute('href', path)
      } else {
        await expect(current).toHaveCount(0)
      }
    })

    test('footer is present with the sample-content notice', async ({ page }) => {
      await page.goto(path)
      const contentinfo = page.getByRole('contentinfo')
      await expect(contentinfo).toBeVisible()
      await expect(contentinfo).toContainText(NOTICE)
      await expect(contentinfo.getByRole('link', { name: 'capital@yukti.vc' })).toBeVisible()
      const current = contentinfo.locator('[aria-current]')
      await expect(current).toHaveCount(1)
      await expect(current).toHaveAttribute('aria-current', 'page')
      await expect(current).toHaveText(footer)
      await expect(current).toHaveAttribute('href', path)
    })

    test('images have alt text and Devanagari text is marked lang="hi"', async ({ page }) => {
      await page.goto(path)
      await expect(page.locator('img:not([alt])')).toHaveCount(0)
      const unmarked = await page.evaluate(() => {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
        const found = []
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          if (/[\u0900-\u097F]/.test(node.data) && node.parentElement.closest('[lang]')?.lang !== 'hi') {
            found.push(node.data.trim())
          }
        }
        return found
      })
      expect(unmarked).toEqual([])
    })
  })
}
