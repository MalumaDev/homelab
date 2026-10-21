// S5b step 5 in a real browser (docs/plans/s5-working-together.md): a document pinned from its More menu is on the
// home's Pinned list, and unpinned there (FR-E-12, AC-E-12-1); on every browser and size of playwright.config.ts,
// with no content security policy violation (the fixture).
import { expect } from '@playwright/test'
import { created, newCollection, signedIn } from './home.ts'
import { test } from './policy.ts'

test('AC-E-12-1 a document pinned from its menu is on the home, and unpinned there', async ({
  page,
}, testInfo) => {
  const name = `Pins ${testInfo.project.name} ${Date.now()}`
  const title = `Pinned ${testInfo.project.name} ${Date.now()}`
  await page.goto('/')
  await page.getByRole('button', { name: 'Bruno Example' }).click()
  await signedIn(page)
  await newCollection(page)
  await page.getByLabel('Name').fill(name)
  await page.getByRole('button', { name: 'Create collection' }).click()
  await created(page, name)
  await page.getByLabel('Title').fill(title)
  await page.getByRole('button', { name: 'Create document' }).click()
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  await page.getByRole('button', { name: 'More actions' }).click()
  await page.getByRole('menuitem', { name: 'Pin', exact: true }).click()
  await page.getByRole('button', { name: 'More actions' }).click()
  await expect(page.getByRole('menuitem', { name: 'Unpin' })).toBeVisible()
  await page.keyboard.press('Escape')

  await page.goto('/')
  const pinned = page.getByRole('region', { name: 'Pinned' })
  await expect(pinned.getByRole('link', { name: title })).toBeVisible()
  await pinned.getByRole('button', { name: `Pin ${title}` }).click()
  await expect(pinned.getByRole('link', { name: title })).toHaveCount(0)
})
