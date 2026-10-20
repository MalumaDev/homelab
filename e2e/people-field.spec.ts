// The field that adds people or groups, at the foot of a long form at phone width (task-89): its list opened
// below the screen's edge, choosing in it scrolled the page, and WebKit lost the choice, adding no one. Since S5b
// the form is the new-collection dialog, which scrolls at phone width with a git collection's longer form; on
// every browser and size. Ivy is this test's own account.
import { expect } from '@playwright/test'
import { signedIn, newCollection } from './home.ts'
import { test } from './policy.ts'

test('AC-A-07-1 a group added from the foot of a long page, by touch and by keyboard', async ({
  page,
}, testInfo) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Ivy Example' }).click()
  await signedIn(page)
  await newCollection(page)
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
