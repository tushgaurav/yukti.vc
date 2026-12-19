// Shared fixtures and data for the spec files. Not a spec itself, so
// Playwright does not collect it as a test file.
import { test as base, expect } from '@playwright/test'

export { expect }

// Every built page. `nav` is the header link marked aria-current="page"
// (none on the home page); `footer` is the footer link marked current.
export const PAGES = [
  { path: '/', nav: null, footer: 'Home' },
  { path: '/about/', nav: 'About', footer: 'About' },
  { path: '/offer/', nav: 'What we offer', footer: 'What we offer' },
  { path: '/partners/', nav: 'Partners', footer: 'Partners' },
]

export const INBOX = 'capital@yukti.vc'

// Every link to the studio inbox outside the dialog itself opens the dialog.
export const CONTACT_TRIGGERS = `body > :not(dialog) a[href^="mailto:${INBOX}"]`

// Dialog heading chosen by data-contact (src/site.js). Anything else gets
// the general prompt.
export const CONTACT_HEADINGS = {
  founder: 'Build with us',
  partner: 'Partner with us',
  careers: 'Join the studio',
  visit: 'Visit the workshop',
}
export const contactHeading = key => CONTACT_HEADINGS[key] ?? 'Get in touch'

export const test = base.extend({
  // Fails any test whose page throws, logs a console error or gets a 4xx/5xx
  // response, so every interaction below is also an error check.
  pageErrors: [async ({ page }, use) => {
    const errors = []
    page.on('pageerror', error => errors.push(`pageerror: ${error.message}`))
    page.on('console', message => {
      if (message.type() === 'error') errors.push(`console.error: ${message.text()}`)
    })
    page.on('response', response => {
      if (response.status() >= 400) errors.push(`HTTP ${response.status()}: ${response.url()}`)
    })
    await use(errors)
    expect(errors, 'page errors, console errors and failed requests').toEqual([])
  }, { auto: true }],

  // Stubbed clipboard: navigator.clipboard.writeText records into this array.
  clipboard: async ({ page }, use) => {
    const writes = []
    await page.exposeFunction('recordClipboardWrite', text => { writes.push(text) })
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: text => window.recordClipboardWrite(text) },
      })
    })
    await use(writes)
  },
})

export async function fontsReady(page) {
  await page.evaluate(() => document.fonts.ready.then(() => true))
}

// Load lazy images now so layout checks see the final page.
export async function loadAllImages(page) {
  await page.evaluate(() => Promise.all([...document.images].map(image => {
    image.loading = 'eager'
    return image.decode()
  })))
}
