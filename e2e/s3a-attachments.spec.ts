// S3a step 7 in a real browser (docs/plans/s3a-editor-realtime.md): files attached from the "/" menu, an image
// described and made the cover, a file offered for download; on every browser and size of playwright.config.ts,
// with an accessibility check and, by the fixture, no content security policy violation (decision-22).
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

// A one-pixel PNG, synthetic.
const pixel = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

// A file chosen from the "/" menu, in the browser's own chooser.
const attach = async (
  page: Page,
  entry: 'Image' | 'File',
  file: Readonly<{ name: string; mimeType: string; buffer: Buffer }>,
) => {
  const text = page.getByRole('textbox', { name: 'Document' })
  await text.click()
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await page.keyboard.type(`/${entry}`)
  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('option', { name: entry, exact: true }).click()
  await (await chooser).setFiles(file)
}

test('AC-C-10-1 AC-C-10-2 an image attached shows, is described and becomes the cover; a PDF is a download', async ({
  page,
}, testInfo) => {
  const name = `Files ${testInfo.project.name} ${Date.now()}`
  await page.goto('/')
  await page.getByRole('button', { name: 'Ada Example' }).click()
  await signedIn(page)
  await newCollection(page)
  await page.getByLabel('Name').fill(name)
  await page.getByRole('button', { name: 'Create collection' }).click()
  await created(page, name)
  await page.getByLabel('Title').fill('Report')
  await page.getByRole('button', { name: 'Create document' }).click()
  await expect(page.getByText('Saved')).toBeVisible({ timeout: 15_000 })

  await attach(page, 'Image', { name: 'chart.png', mimeType: 'image/png', buffer: pixel })
  const image = page.getByRole('textbox', { name: 'Document' }).locator('img.attached-image')
  await expect(image).toBeVisible()
  await expect
    .poll(async () =>
      image.evaluate((img) => (img instanceof HTMLImageElement ? img.naturalWidth : 0)),
    )
    .toBe(1)
  const bar = page.getByRole('toolbar', { name: 'Image' })
  await bar.getByRole('textbox', { name: 'Image description' }).fill('Sales by month')
  await bar.getByRole('textbox', { name: 'Image description' }).press('Enter')
  await expect(image).toHaveAttribute('alt', 'Sales by month')
  await bar.getByRole('button', { name: 'Use as cover' }).click()
  await expect(page.locator('article > div > img[alt=""]').first()).toBeVisible()
  await accessible(page)

  await attach(page, 'File', {
    name: 'Notes.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.7\n'),
  })
  const link = page
    .getByRole('textbox', { name: 'Document' })
    .getByRole('link', { name: 'Notes.pdf' })
  await expect(link).toHaveAttribute('download', 'Notes.pdf')
  await expect(page.getByText('Saved')).toBeVisible()

  // Read again from the server: both are in the document, the cover on the page.
  await page.reload()
  await expect(
    page.getByRole('textbox', { name: 'Document' }).locator('img[alt="Sales by month"]'),
  ).toBeVisible()
  await expect(
    page.getByRole('textbox', { name: 'Document' }).getByRole('link', { name: 'Notes.pdf' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Remove cover' }).click()
  await expect(page.getByRole('button', { name: 'Remove cover' })).toHaveCount(0)
  await accessible(page)
})
