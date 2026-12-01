// S3a step 8 in a real browser (docs/plans/s3a-editor-realtime.md): a document written in the editor, then
// exported as one HTML file and opened with no network, printed, and read through its share link, each drawn
// from the document's JSON (FR-B-24, decision-24); on every browser and size of playwright.config.ts, with no
// content security policy violation (the fixture).
import { readFile } from 'node:fs/promises'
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

// A document with a heading, red words and a task, written as a member writes it.
const written = async (page: Page, name: string) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Ada Example' }).click()
  await signedIn(page)
  await newCollection(page)
  await page.getByLabel('Name').fill(name)
  await page.getByRole('button', { name: 'Create collection' }).click()
  await created(page, name)
  await page.getByLabel('Title').fill('Handbook')
  await page.getByRole('button', { name: 'Create document' }).click()
  // Connected first: the editor is made again when its connection arrives, and the focus with it (task-82).
  await expect(page.getByText('Saved')).toBeVisible({ timeout: 15_000 })
  const text = page.getByRole('textbox', { name: 'Document' })
  await text.click()
  await page.keyboard.type('Arrival 🚀')
  await page.keyboard.press('Enter')
  await page.keyboard.type('Read the guide')
  // The paragraph selected by a triple click: Shift+Home selects nothing in WebKit.
  await text.getByText('Read the guide').click({ clickCount: 3 })
  const bar = page.getByRole('toolbar', { name: 'Formatting' })
  await bar.getByRole('button', { name: 'More formatting' }).click()
  await page.getByRole('menuitem', { name: 'Red text' }).click()
  await expect(text.locator('span[style*="--hue-red-ink"]')).toHaveText('Read the guide')
  await expect(page.getByText('Saved')).toBeVisible()
  return text
}

test('AC-B-24-1 a document exported as HTML opens with no network, drawn as in the system, with no script', async ({
  page,
  context,
}, testInfo) => {
  await written(page, `Export ${testInfo.project.name} ${Date.now()}`)
  // Downloaded again until it holds the colour, sent a moment after "Saved" may already show (AC-B-24-4).
  let html = ''
  await expect(async () => {
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'More actions' }).click()
    await page.getByRole('menuitem', { name: 'Export as HTML' }).click()
    html = await readFile(await (await download).path(), 'utf8')
    expect(html).toContain('Read the guide</span>')
  }).toPass()
  expect(html).not.toMatch(/<script/i)
  await context.setOffline(true)
  const opened = await context.newPage()
  await opened.setContent(html)
  await expect(opened.getByRole('heading', { level: 1 })).toHaveText('Handbook')
  await expect(opened.locator('span[style*="--hue-red-ink"]')).toHaveText('Read the guide')
  await expect(opened.locator('img.emoji[alt="🚀"]')).toHaveJSProperty('complete', true)
  expect(
    await opened
      .locator('img.emoji')
      .evaluate((img) => (img instanceof HTMLImageElement ? img.naturalWidth : 0)),
  ).toBeGreaterThan(0)
  await context.setOffline(false)
})

test('AC-B-24-2 a printed document holds its title and text only', async ({ page }, testInfo) => {
  await written(page, `Print ${testInfo.project.name} ${Date.now()}`)
  await page.getByRole('button', { name: 'More actions' }).click()
  await expect(page.getByRole('menuitem', { name: 'Print', exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByRole('heading', { level: 1, name: 'Handbook' })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Document' })).toContainText('Read the guide')
  await expect(page.getByRole('banner')).toBeHidden()
  await expect(page.getByRole('navigation', { name: 'Breadcrumbs' })).toBeHidden()
  await expect(page.getByRole('button', { name: 'More actions' })).toBeHidden()
  await expect(page.getByRole('button', { name: 'Share', exact: true })).toBeHidden()
  await expect(page.getByText('Saved')).toBeHidden()
  await page.emulateMedia({ media: 'screen' })
})

test('AC-B-24-3 AC-C-15-1 a share link shows the colour and the emoji as the editor does', async ({
  page,
  browser,
  watch,
}, testInfo) => {
  await written(page, `Shared ${testInfo.project.name} ${Date.now()}`)
  await page.getByRole('button', { name: 'Share', exact: true }).click()
  await page.getByRole('menuitem', { name: 'Public link…' }).click()
  await page.getByRole('button', { name: 'Create public link' }).click()
  const address = await page.getByRole('textbox', { name: 'Public link address' }).inputValue()
  const { viewport } = testInfo.project.use
  const outside = await browser.newContext(viewport === undefined ? {} : { viewport })
  await watch(outside)
  const reader = await outside.newPage()
  // "Saved" may still show from before the colour, sent a moment later: the page is read again until it has it
  // (AC-B-24-4).
  await expect(async () => {
    await reader.goto(address)
    await expect(reader.locator('span[style*="--hue-red-ink"]')).toHaveText('Read the guide', {
      timeout: 1000,
    })
  }).toPass()
  await expect(reader.locator('img.emoji[alt="🚀"]')).toBeVisible()
  await accessible(reader)
  await outside.close()
})
