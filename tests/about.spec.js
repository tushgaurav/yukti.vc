import { expect, test } from './fixtures.js'

const TEAM = ['Mira Sen', 'Kabir Rao', 'Leela Bose', 'Harpreet Gill', 'Dev Chauhan', 'Ananya Pillai']

test.beforeEach(async ({ page }) => {
  await page.goto('/about/')
})

test('the युक्ति headword is marked as Hindi', async ({ page }) => {
  const headword = page.getByText('युक्ति', { exact: true })
  await expect(headword).toBeVisible()
  await expect(headword).toHaveAttribute('lang', 'hi')
})

test('the team section lists six people with their roles', async ({ page }) => {
  const team = page.locator('#team')
  await expect(team.getByRole('heading', { level: 2 })).toHaveText('Who’s here')
  const people = team.getByRole('listitem')
  await expect(people).toHaveCount(6)
  await expect(team.locator('.who')).toHaveText(TEAM)
  for (const person of await people.all()) {
    await expect(person.locator('.role')).toBeVisible()
  }
})

test('the hiring line opens the careers prompt', async ({ page }) => {
  await page.locator('#team').getByRole('link', { name: 'Write to us' }).click()
  await expect(page.getByRole('dialog').getByRole('heading')).toHaveText('Join the studio')
})
