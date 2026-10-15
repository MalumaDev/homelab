// S3a step 9 in a real browser (docs/plans/s3a-editor-realtime.md): a template written in the editor and a
// document made from it (the template changed afterwards: templates.test.ts, AC-B-11-1); on every browser and size of playwright.config.ts,
// with an accessibility check and no content security policy violation (the fixture).
import { AxeBuilder } from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'
import { test } from './policy.ts'

const accessible = async (page: Page): Promise<void> => {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(result.violations.map((violation) => violation.id)).toEqual([])
}

test('AC-B-11-2 AC-B-11-3 a template written in the editor, listed apart, and a document made from it', async ({
  page,
}, testInfo) => {
  const name = `Templates ${testInfo.project.name} ${Date.now()}`
  await page.goto('/')
  await page.getByRole('button', { name: 'Ada Example' }).click()
  await expect(page.getByRole('heading', { name: 'Your collections' })).toBeVisible()
  await page.getByLabel('Name').fill(name)
  await page.getByRole('button', { name: 'Create collection' }).click()
  await page.getByRole('link', { name }).click()

  // The template, made and written in the editor.
  await page.getByRole('textbox', { name: 'New template' }).fill('Weekly report')
  await page.getByRole('button', { name: 'Create template' }).click()
  await expect(page.getByText(/A template: new documents/)).toBeVisible()
  await expect(page.getByText('Saved')).toBeVisible({ timeout: 15_000 })
  const text = page.getByRole('textbox', { name: 'Document' })
  await text.click()
  await page.keyboard.type('Done this week')
  await expect(page.getByText('Saved')).toBeVisible()
  await accessible(page)

  // Back in the collection: the template is listed apart, not in the tree.
  await page.goto(page.url().replace(/\/documents\/.*/, '/'))
  await page.getByRole('link', { name }).click()
  await expect(
    page.getByRole('region', { name: 'Templates' }).getByRole('link', { name: 'Weekly report' }),
  ).toBeVisible()
  await expect(page.getByText('This collection has no documents yet.')).toBeVisible()

  // A document from it, with no title of its own.
  await page.getByRole('button', { name: /Start from/ }).click()
  await page.getByRole('option', { name: 'Weekly report' }).click()
  await page.getByRole('button', { name: 'Create document' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Weekly report' })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Document' })).toContainText('Done this week')
  await expect(page.getByText(/A template: new documents/)).toHaveCount(0)
  await accessible(page)
})
