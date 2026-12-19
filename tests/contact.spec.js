import { CONTACT_TRIGGERS, INBOX, PAGES, contactHeading, expect, test } from './fixtures.js'

const MAILTO = new RegExp(`^mailto:${INBOX.replaceAll('.', '\\.')}(\\?|$)`)

for (const viewport of [{ width: 1280, height: 800 }, { width: 375, height: 812 }]) {
  test.describe(`at ${viewport.width}px`, () => {
    test.use({ viewport })

    for (const { path } of PAGES) {
      test(`every inbox link on ${path} opens the contact dialog`, async ({ page, clipboard }) => {
        await page.goto(path)
        const dialog = page.getByRole('dialog')
        const triggers = page.locator(CONTACT_TRIGGERS)
        const total = await triggers.count()
        expect(total).toBeGreaterThan(0)

        const tested = []
        const skipped = []
        for (let i = 0; i < total; i++) {
          const trigger = triggers.nth(i)
          const href = await trigger.getAttribute('href')
          const contact = await trigger.getAttribute('data-contact')
          const label = `${path} trigger ${i} (${contact}, ${href})`

          // Open a closed <details> that holds the trigger.
          const summary = trigger.locator('xpath=ancestor::details[not(@open)][1]/summary')
          if (await summary.count()) await summary.click()
          if (!await trigger.isVisible()) {
            skipped.push(label)
            continue
          }

          expect(href, label).toMatch(MAILTO)
          await expect(trigger, label).toHaveAttribute('aria-haspopup', 'dialog')

          // focus() scrolls a trigger below the fold into view.
          await trigger.focus()
          await page.keyboard.press('Enter')
          await expect(dialog, label).toBeVisible()
          await expect(dialog, label).toBeInViewport({ ratio: 1 })
          const heading = contactHeading(contact)
          await expect(dialog.getByRole('heading', { level: 2 }), label).toHaveText(heading)
          await expect(dialog, label).toHaveAccessibleName(heading)
          await expect(dialog.getByRole('link', { name: 'Open email app' }), label).toHaveAttribute('href', href)

          const status = dialog.getByRole('status')
          await expect(status, label).toHaveText('Copy')
          await dialog.getByRole('button', { name: 'Copy email address' }).click()
          await expect(status, label).toHaveText('Copied')
          expect(clipboard.at(-1), label).toBe(INBOX)

          await page.keyboard.press('Escape')
          await expect(dialog, label).toBeHidden()
          await expect(trigger, label).toBeFocused()
          tested.push(label)
        }

        if (skipped.length) test.info().annotations.push({ type: 'skipped triggers', description: skipped.join('; ') })
        expect(tested.length).toBeGreaterThan(0)
        expect(clipboard).toHaveLength(tested.length)
      })
    }
  })
}

test('the close button and a backdrop click both dismiss the dialog', async ({ page }) => {
  await page.goto('/partners/')
  const dialog = page.getByRole('dialog')
  const trigger = page.getByRole('main').getByRole('link', { name: 'Partner with us' }).first()

  await trigger.click()
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('heading')).toHaveText('Partner with us')
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(dialog).toBeHidden()

  await trigger.click()
  await expect(dialog).toBeVisible()
  await page.mouse.click(5, 5)
  await expect(dialog).toBeHidden()
})

test('the Copied confirmation resets after two seconds', async ({ page, clipboard }) => {
  await page.clock.install()
  await page.goto('/about/')
  await page.getByRole('banner').getByRole('link', { name: 'Get in touch' }).click()
  const status = page.getByRole('dialog').getByRole('status')
  await page.getByRole('button', { name: 'Copy email address' }).click()
  await expect(status).toHaveText('Copied')
  expect(clipboard).toEqual([INBOX])
  await page.clock.runFor(2100)
  await expect(status).toHaveText('Copy')
})

test('a failed clipboard write selects the address instead', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new DOMException('Denied', 'NotAllowedError')) },
    })
  })
  await page.goto('/')
  await page.getByRole('banner').getByRole('link', { name: 'Get in touch' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Copy email address' }).click()
  await expect(dialog.getByRole('status')).toHaveText('Selected')
  expect(await page.evaluate(() => getSelection().toString().trim())).toBe(INBOX)
})
