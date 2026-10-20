// The home and its new-collection dialog as the end-to-end tests reach them (FR-B-01, FR-E-14): a member is in
// once their bell is there; a collection is made from the sidebar's New collection, a drawer at 360 px; once made
// it opens, and its address is what the other members go to.
import { expect, type Page } from '@playwright/test'

export const signedIn = async (page: Page): Promise<void> => {
  await expect(page.getByRole('button', { name: /^Notifications/ })).toBeVisible()
}

export const newCollection = async (page: Page): Promise<void> => {
  // Loaded first: at 360 px the sidebar is a drawer behind its menu button.
  await signedIn(page)
  const menu = page.getByRole('button', { name: 'Open navigation' })
  if (await menu.isVisible()) await menu.click()
  // The sidebar's: a first-time home offers one too.
  await page
    .getByRole('navigation', { name: 'Collections' })
    .getByRole('button', { name: 'New collection' })
    .click()
  await expect(page.getByRole('dialog', { name: 'New collection' })).toBeVisible()
}

// The collection just made, open: its address.
export const created = async (page: Page, name: string): Promise<string> => {
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
  return new URL(page.url()).pathname
}
