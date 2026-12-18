import { expect, test } from './fixtures.js'

const TEAM = ['Mira Sen', 'Kabir Rao', 'Leela Bose', 'Harpreet Gill', 'Dev Chauhan', 'Ananya Pillai']

test('the युक्ति headword is marked as Hindi', async ({ page }) => {
  await page.goto('/about/')
  const headword = page.getByText('युक्ति', { exact: true })
  await expect(headword).toBeVisible()
  await expect(headword).toHaveAttribute('lang', 'hi')
})

test('the team section lists six people', async ({ page }) => {
  await page.goto('/about/')
  const team = page.locator('#team')
  await expect(team.getByRole('heading', { level: 2 })).toHaveText('The people you’ll work with')
  const table = team.getByRole('table', { name: 'The people you’ll work with' })
  await expect(table.getByRole('rowheader')).toHaveText(TEAM)
  await expect(table.locator('tbody tr')).toHaveCount(6)
  await expect(table.getByRole('columnheader')).toHaveText(['Name', 'Role', 'Background', 'Ask about'])
})

test.describe('IST clock', () => {
  const clock = page => page.locator('time[data-clock]')

  test('shows an HH:MM time when JavaScript runs', async ({ page }) => {
    await page.goto('/about/')
    await expect(clock(page)).toHaveText(/^\d{2}:\d{2}$/)
    await expect(clock(page)).toHaveAttribute('data-live', '')
    await expect(clock(page)).toHaveAttribute('datetime', /^\d{2}:\d{2}$/)
  })

  test('reads India time and ticks over at the minute', async ({ page }) => {
    // 06:29:30 UTC is 11:59:30 in Noida.
    await page.clock.install({ time: new Date('2026-12-18T06:29:30Z') })
    await page.goto('/about/')
    await expect(clock(page)).toHaveText('11:59')
    await expect(clock(page)).toHaveAttribute('datetime', '11:59')
    await page.clock.runFor(31_000)
    await expect(clock(page)).toHaveText('12:00')
    await expect(clock(page)).toHaveAttribute('datetime', '12:00')
  })

  test('uses a 24-hour clock that starts at 00:00', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-18T18:30:10Z') })
    await page.goto('/about/')
    await expect(clock(page)).toHaveText('00:00')
  })

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false })

    test('shows the static UTC offset', async ({ page }) => {
      await page.goto('/about/')
      await expect(clock(page)).toHaveText('UTC+5:30')
      await expect(clock(page)).not.toHaveAttribute('data-live')
    })
  })
})
