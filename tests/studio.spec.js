import { expect, test } from '@playwright/test'

test('artwork, headline and navigation fit phone, tablet and desktop', async ({page}) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  await page.evaluate(() => Promise.all([...document.images].map(image => {
    image.loading = 'eager'
    return image.decode()
  })))
  for (const width of [320, 375, 430, 760, 768, 820, 1024, 1440, 1920]) {
    await page.setViewportSize({width, height: 870})
    const {fits, lines, overlap, covered} = await page.evaluate(() => {
      const box = selector => document.querySelector(selector).getBoundingClientRect()
      const links = box('nav')
      const scene = box('.scene')
      const image = box('.artboard')
      return {
        fits: document.documentElement.scrollWidth === innerWidth,
        lines: Math.round(box('h1').height / parseFloat(getComputedStyle(document.querySelector('h1')).lineHeight)),
        overlap: links.width > 0 && (links.left < box('.brand').right || links.right > box('.secondary').left),
        covered: image.top <= scene.top + 1 && image.bottom + 1 >= scene.bottom && image.width >= scene.width,
      }
    })
    expect({fits, lines, overlap, covered}, String(width)).toEqual({fits:true, lines:2, overlap:false, covered:true})
  }
  expect(errors).toEqual([])
})

test('mobile menu is keyboard-accessible and brings each section into view', async ({page}) => {
  await page.setViewportSize({width:375, height:812})
  await page.goto('/')
  const menu = page.getByRole('button', {name:'Menu'})
  await menu.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('nav a').first()).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  for(const id of ['studio', 'focus', 'approach', 'faq']) {
    await menu.click()
    const link = page.locator('nav a[href="#' + id + '"]')
    await link.click()
    await expect(menu).toHaveAttribute('aria-expanded','false')
    await expect(page.locator('#' + id + ' h2')).toBeInViewport()
    await expect(link).toHaveAttribute('aria-current','location')
  }
  await page.locator('summary').nth(1).click()
  await expect(page.locator('details').nth(1).locator('p')).toBeVisible()
  await page.locator('summary').nth(1).press('Space')
  await expect(page.locator('details').nth(1).locator('p')).toBeHidden()
  await page.locator('.back').click()
  await expect(page.locator('h1')).toBeInViewport()
})

test('contact dialog uses the correct inbox and returns focus after dismissal', async ({page}) => {
  await page.goto('/')
  const copied = []
  await page.exposeFunction('saveCopy', text => copied.push(text))
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: text => window.saveCopy(text) } })
  })
  await page.reload()
  const dialog = page.getByRole('dialog')
  const ctas = page.locator('[data-contact]')
  await page.locator('summary').nth(2).click()
  for (const cta of await ctas.all()) {
    await cta.focus()
    await cta.press('Enter')
    await expect(dialog).toBeVisible()
    const href = await cta.getAttribute('href')
    expect(href).toMatch(/^mailto:capital@yukti\.vc(\?|$)/)
    await expect(dialog.getByRole('link')).toHaveAttribute('href', href)
    await expect(dialog.getByRole('heading')).toHaveText(await cta.getAttribute('data-contact') === 'founder' ? 'Build with us' : 'Get in touch')
    await dialog.getByRole('button', {name:'Copy email address'}).click()
    await expect(dialog.getByRole('status')).toHaveText('Copied')
    expect(copied.pop()).toBe('capital@yukti.vc')
    await page.keyboard.press('Escape')
    await expect(dialog).not.toBeVisible()
    await expect(cta).toBeFocused()
  }
})

test('the gripper respects reduced motion and can be played or paused', async ({page}) => {
  await page.goto('/')
  const arm = page.locator('.tool')
  await expect(arm).toHaveCSS('animation-play-state','paused')
  await page.getByRole('button', {name:'Play animation'}).click()
  await expect(arm).toHaveCSS('animation-play-state','running')
  await page.getByRole('button', {name:'Pause animation'}).click()
  await expect(arm).toHaveCSS('animation-play-state','paused')
  await page.emulateMedia({reducedMotion:'no-preference'})
  await expect(arm).toHaveCSS('animation-play-state','running')
  await page.locator('footer').scrollIntoViewIfNeeded()
  await expect(arm).toHaveCSS('animation-play-state','paused')
})
