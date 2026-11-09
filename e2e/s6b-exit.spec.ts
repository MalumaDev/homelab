// S6b's exit (docs/plans/s6-finding.md, S6b step 7), written as its steps arrive: inside a document, its outline
// follows the reading and goes to a heading, its words are found and replaced, and its previous and next sibling are
// offered; a compact layout is remembered. On every browser and size, with an accessibility check and no content security policy violation.
import { AxeBuilder } from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'
import { created, newCollection } from './home.ts'
import { test } from './policy.ts'

const accessible = async (page: Page): Promise<void> => {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(result.violations.map((violation) => violation.id)).toEqual([])
}

// A document made from the collection's page, its title given.
const newDocument = async (page: Page, collection: string, title: string): Promise<void> => {
  await page.goto(collection)
  await page.getByLabel('Title').fill(title)
  await page.getByRole('button', { name: 'Create document' }).click()
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  await expect(page.getByText('Saved')).toBeVisible({ timeout: 15_000 })
}

test('AC-F-07-1 AC-F-07-2 AC-F-09-1 a document’s outline follows the reading and goes to a heading; its words are found and replaced; its siblings are offered', async ({
  page,
}) => {
  test.slow()
  await page.goto('/')
  await page.getByRole('button', { name: 'Ada Example' }).click()
  await newCollection(page)
  const name = `Runbooks ${String(Date.now())}`
  await page.getByLabel('Name').fill(name)
  await page.getByRole('button', { name: 'Create collection' }).click()
  const collection = await created(page, name)
  await newDocument(page, collection, 'Before the release')
  await newDocument(page, collection, 'Release')

  await test.step('headings typed in the text appear in the outline', async () => {
    await page.getByRole('textbox', { name: 'Document' }).click()
    const words = Array.from({ length: 30 }, (_, line) => `Line ${String(line)} of the steps.`)
    for (const heading of ['Before tagging', 'Steps', 'If something goes wrong']) {
      await page.keyboard.type(`## ${heading}`)
      await page.keyboard.press('Enter')
      for (const line of words) {
        await page.keyboard.insertText(line)
        await page.keyboard.press('Enter')
      }
    }
    await expect(page.getByText('Saved')).toBeVisible({ timeout: 15_000 })
    await page.getByRole('button', { name: 'Outline' }).click()
    const outline = page.getByRole('complementary', { name: 'Outline' })
    await expect(outline.getByRole('button', { name: /^(?!Close)/ })).toHaveText([
      'Before tagging',
      'Steps',
      'If something goes wrong',
    ])
    await accessible(page)
  })

  await test.step('choosing a heading shows it, and the outline marks the one being read', async () => {
    const outline = page.getByRole('complementary', { name: 'Outline' })
    await outline.getByRole('button', { name: 'Steps' }).click()
    await expect(page.getByRole('heading', { name: 'Steps' })).toBeInViewport()
    await expect(outline.getByRole('button', { name: 'Steps' })).toHaveAttribute(
      'aria-current',
      'location',
    )
    await page.getByRole('heading', { name: 'If something goes wrong' }).evaluate((heading) => {
      heading.scrollIntoView({ block: 'start' })
    })
    await expect(outline.getByRole('button', { name: 'If something goes wrong' })).toHaveAttribute(
      'aria-current',
      'location',
    )
  })

  await test.step('Ctrl+F finds words in the document, and an editor replaces them all', async () => {
    await page.getByRole('textbox', { name: 'Document' }).click()
    await page.keyboard.press('ControlOrMeta+f')
    const bar = page.getByRole('search', { name: 'Find and replace' })
    await expect(bar.getByRole('textbox', { name: 'Find in this document' })).toBeFocused()
    await page.keyboard.type('of the steps')
    await expect(bar.getByRole('status')).toHaveText('1 of 90')
    await page.keyboard.press('Enter')
    await expect(bar.getByRole('status')).toHaveText('2 of 90')
    await accessible(page)
    await bar.getByRole('textbox', { name: 'Replace with' }).fill('of the plan')
    await bar.getByRole('button', { name: 'Replace all' }).click()
    await expect(bar.getByRole('status')).toHaveText('No match')
    await expect(page.getByText('Line 29 of the plan.')).toHaveCount(3)
    await expect(page.getByText('Saved')).toBeVisible({ timeout: 15_000 })
    await bar.getByRole('textbox', { name: 'Find in this document' }).press('Escape')
    await expect(bar).toBeHidden()
  })

  await test.step('the previous sibling is offered and opens', async () => {
    await page.getByRole('button', { name: 'Close panel' }).click()
    const siblings = page.getByRole('navigation', { name: 'Previous and next' })
    await siblings.getByRole('link', { name: /Before the release/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Before the release' })).toBeVisible()
    await expect(
      page
        .getByRole('navigation', { name: 'Previous and next' })
        .getByRole('link', { name: /Release/ }),
    ).toBeVisible()
  })
})

test('AC-F-10-1 a compact layout chosen in the account menu is still compact when the member comes back', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Ada Example' }).click()
  const menu = page.getByRole('button', { name: /^Account: / })
  const choose = async (layout: string) => {
    await menu.click()
    await page.getByRole('radio', { name: layout }).click()
    await page.keyboard.press('Escape')
  }
  await choose('Compact')
  await expect(page.locator('html')).toHaveAttribute('data-density', 'compact')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-density', 'compact')
  await accessible(page)
  await choose('Comfortable')
  await expect(page.locator('html')).not.toHaveAttribute('data-density', /./)
})
