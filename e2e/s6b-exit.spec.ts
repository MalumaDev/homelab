// S6b's exit (docs/plans/s6-finding.md, S6b step 7), written as its steps arrive: inside a document, its outline
// follows the reading and goes to a heading, and its previous and next sibling are offered. On every browser and
// size, with an accessibility check and no content security policy violation.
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

test('AC-F-07-1 AC-F-07-2 a document’s outline follows the reading and goes to a heading; its siblings are offered', async ({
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
