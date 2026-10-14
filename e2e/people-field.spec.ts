// The field that adds people or groups, at the foot of a long page at phone width (task-89): its list opened
// below the screen's edge, choosing in it scrolled the page, and WebKit lost the choice, adding no one. With a
// git collection's longer form and an administrator's many collections, on every browser and size. Ivy is this
// test's own account: Grace's pages would otherwise grow for every other test.
import { expect } from '@playwright/test'
import { test } from './policy.ts'

test('AC-A-07-1 a group added from the foot of a long page, by touch and by keyboard', async ({
  page,
}, testInfo) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Ivy Example' }).click()
  await expect(page.getByRole('heading', { name: 'Your collections' })).toBeVisible()
  // Collections enough to put the form at the foot of a long page: personal ones, seen by Ivy alone.
  for (let n = 0; n < 45; n++)
    await page.request.post('/api/collections', {
      data: { name: `Filler ${testInfo.project.name} ${String(n)}`, kind: 'personal' },
    })
  await page.reload()
  await page.getByLabel('Name').fill(`Long page ${testInfo.project.name}`)
  await page.getByRole('radiogroup', { name: 'Kind' }).getByText('Shared').click()
  await page.getByRole('radiogroup', { name: 'Storage' }).getByText('Git repository').click()
  const people = page.getByRole('combobox', { name: 'Add people or groups' }).first()
  await people.fill('editors')
  await page.getByRole('option', { name: 'editors' }).click()
  await expect(page.getByRole('listbox')).toBeHidden()
  await expect(page.getByRole('group', { name: 'Who has access' })).toContainText('editors')
  await people.fill('staff')
  await expect(page.getByRole('option', { name: 'staff' })).toBeVisible()
  await people.press('ArrowDown')
  await people.press('Enter')
  await expect(page.getByRole('group', { name: 'Who has access' })).toContainText('staff')
})
