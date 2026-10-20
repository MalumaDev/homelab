// S3a step 10 in a real browser (docs/plans/s3a-editor-realtime.md): a collection's description written in the
// editor by its owner and shown formatted at the top of its page (FR-B-19); on every browser and size of
// playwright.config.ts, with an accessibility check and no content security policy violation (the fixture).
import { AxeBuilder } from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'
import { signedIn, newCollection, created } from './home.ts'
import { test } from './policy.ts'

const accessible = async (page: Page): Promise<void> => {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(result.violations.map((violation) => violation.id)).toEqual([])
}

test('AC-B-19-1 a collection’s owner writes its description with a heading and a list, and it shows formatted', async ({
  page,
}, testInfo) => {
  const name = `Described ${testInfo.project.name} ${Date.now()}`
  await page.goto('/')
  await page.getByRole('button', { name: 'Ada Example' }).click()
  await signedIn(page)
  await newCollection(page)
  await page.getByLabel('Name').fill(name)
  await page.getByRole('button', { name: 'Create collection' }).click()
  await created(page, name)

  await page.getByRole('button', { name: 'Add a description' }).click()
  const text = page.getByRole('textbox', { name: 'Description' })
  await text.click()
  await page.keyboard.type('## How we work')
  await page.keyboard.press('Enter')
  await page.keyboard.type('- Write it down')
  await page.getByRole('button', { name: 'Save description' }).click()

  await expect(page.getByRole('heading', { level: 2, name: 'How we work' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { level: 2, name: 'How we work' })).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: 'Write it down' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Edit description' })).toBeVisible()
  await accessible(page)
})
