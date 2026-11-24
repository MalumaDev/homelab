// S1's exit, as a member walks it (docs/plans/s1-walking-skeleton.md), on every browser and size of
// playwright.config.ts, with an accessibility check on every screen (NFR-020).
import { AxeBuilder } from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'
import { signedIn, newCollection, created } from './home.ts'
import { test } from './policy.ts'

const signInAs = async (page: Page, account: string): Promise<void> => {
  await page.goto('/')
  await page.getByRole('button', { name: account }).click()
}

const accessible = async (page: Page): Promise<void> => {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(result.violations.map((violation) => violation.id)).toEqual([])
}

test('a member signs in, creates a personal collection and a document, and reads it', async ({
  page,
}, testInfo) => {
  const name = `Notes ${testInfo.project.name} ${Date.now()}`
  await signInAs(page, 'Ada Example')
  await signedIn(page)
  await accessible(page)

  await newCollection(page)
  await expect(
    page.getByText(/private within the system, not from whoever runs the server/),
  ).toBeVisible()
  await accessible(page)
  await page.getByLabel('Name').fill(name)
  await page.getByRole('button', { name: 'Create collection' }).click()
  await created(page, name)
  await expect(page.getByText('This collection has no documents yet.')).toBeVisible()
  await accessible(page)

  await page.getByLabel('Title').fill('Plan')
  await page.getByRole('button', { name: 'Create document' }).click()
  await expect(page.getByRole('heading', { name: 'Plan' })).toBeVisible()
  // Since S3a a document opens in the editor, saved as it is typed (FR-C-01, FR-C-05).
  await expect(page.getByRole('textbox', { name: 'Document' })).toBeVisible()
  await expect(page.getByText('Saved')).toBeVisible({ timeout: 15_000 })
  await accessible(page)
})

test('an administrator creates a shared collection', async ({ page }, testInfo) => {
  const name = `Team ${testInfo.project.name} ${Date.now()}`
  await signInAs(page, 'Grace Example')
  await signedIn(page)
  await newCollection(page)
  await page.getByRole('radiogroup', { name: 'Kind' }).getByText('Shared').click()
  await page.getByLabel('Name').fill(name)
  await page.getByRole('button', { name: 'Create collection' }).click()
  await created(page, name)
  await expect(page.getByText('Your role: Collection administrator')).toBeVisible()
  await accessible(page)
})

test('AC-G-13-1 a member who chooses Italian finds it again at the next sign-in', async ({
  page,
}) => {
  await signInAs(page, 'Carla Example')
  // Language, theme and signing out live in the member's own menu (FR-G-13, FR-F-12).
  await page.getByRole('button', { name: /Carla Example/ }).click()
  await page.getByLabel(/Language|Lingua/).selectOption('it')
  await expect(page.getByRole('button', { name: /^Notifiche/ })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'it')
  await page.getByRole('button', { name: 'Esci' }).click()
  // The page shown once signed out leads back to the provider, which shows its login again (prompt=login), so the
  // member chooses who signs in.
  await page.getByRole('link', { name: /Sign in again|Accedi di nuovo/ }).click()
  await page.getByRole('button', { name: 'Carla Example' }).click()
  await expect(page.getByRole('button', { name: /^Notifiche/ })).toBeVisible()
  await accessible(page)
})

test('AC-F-12-1 a member who chooses the dark interface finds it again at the next sign-in', async ({
  page,
}) => {
  await signInAs(page, 'Carla Example')
  await page.getByRole('button', { name: /Carla Example/ }).click()
  await page.getByRole('radio', { name: /Dark|Scuro/ }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.getByRole('button', { name: /Sign out|Esci/ }).click()
  await page.getByRole('link', { name: /Sign in again|Accedi di nuovo/ }).click()
  await page.getByRole('button', { name: 'Carla Example' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await accessible(page)
})
