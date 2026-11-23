// S6a's exit (docs/plans/s6-finding.md, step 8): a member writes words in a document and finds it within seconds by
// another form of each, in Italian and in English, with the words marked; a filter narrows; another member who may
// not read it never finds it; the palette, opened from the keyboard, finds the document by part of its title and
// opens it, and offers the full search. On every browser and size, with an accessibility check and no content
// security policy violation. Each search carries a word only this run writes, as every project shares the server.
import { AxeBuilder } from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'
import { created, newCollection, signedIn } from './home.ts'
import { test } from './policy.ts'

const accessible = async (page: Page): Promise<void> => {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(result.violations.map((violation) => violation.id)).toEqual([])
}

test('AC-F-01-1 AC-F-02-1 AC-F-03-1 AC-F-04-1 AC-F-05-1 AC-F-08-1 a member finds what they wrote, by its other forms, and another member never does', async ({
  browser,
  watch,
}, testInfo) => {
  test.slow()
  const { baseURL, viewport, userAgent } = testInfo.project.use
  const options = {
    ...(baseURL === undefined ? {} : { baseURL }),
    ...(viewport === undefined ? {} : { viewport }),
    ...(userAgent === undefined ? {} : { userAgent }),
  }
  const pages: Page[] = []
  for (const account of ['Ada Example', 'Bruno Example']) {
    const context = await browser.newContext(options)
    await watch(context)
    const page = await context.newPage()
    await page.goto('/')
    await page.getByRole('button', { name: account }).click()
    await signedIn(page)
    pages.push(page)
  }
  const [ada, bruno] = pages
  if (ada === undefined || bruno === undefined) throw new Error('two members')
  // A word of letters only, as no other run writes it: random, since runs start in the same millisecond.
  const own = `zq${Array.from({ length: 10 }, () => 'abcdefghijklmnopqrstuvwxyz'.charAt(Math.floor(Math.random() * 26))).join('')}`
  const name = `Notes ${own}`
  const title = `Riavvio ${own}`

  await test.step('a member writes words in a document of her own', async () => {
    await newCollection(ada)
    await ada.getByLabel('Name').fill(name)
    await ada.getByRole('button', { name: 'Create collection' }).click()
    await created(ada, name)
    await ada.getByLabel('Title').fill(title)
    await ada.getByRole('button', { name: 'Create document' }).click()
    await expect(ada.getByRole('heading', { level: 1, name: title })).toBeVisible()
    await expect(ada.getByText('Saved')).toBeVisible({ timeout: 15_000 })
    await ada.getByRole('textbox', { name: 'Document' }).click()
    await ada.keyboard.type(`Perché riavviare i servizi, restarting services. ${own}`)
    await expect(ada.getByText('Saved')).toBeVisible({ timeout: 15_000 })
  })

  await test.step('she finds it within seconds by other forms of its words, the words marked', async () => {
    // The index is brought up to date outside the request, within seconds of the store (AC-F-05-1): the search
    // asked again until it is. Each answer given 3 s to show: under the whole suite the page took more than the 1 s
    // it had, and each attempt began again (task-112).
    const found = ada.getByRole('link', { name: title })
    await expect(async () => {
      await ada.goto(`/search?words=${encodeURIComponent(`perche riavvio servizio ${own}`)}`)
      await expect(found).toBeVisible({ timeout: 3000 })
    }).toPass({ timeout: 10_000 })
    const field = ada.getByRole('searchbox', { name: 'Search every document you may read' })
    await expect(ada.locator('li mark').filter({ hasText: /^Perché$/ })).toBeVisible()
    await expect(ada.getByText(new RegExp(`^${name} · changed`))).toBeVisible()
    await field.fill(`restart service ${own}`)
    await expect(ada.getByRole('status')).toHaveText('1 result')
    await expect(found).toBeVisible()
    await accessible(ada)
  })

  await test.step('a filter narrows the words, and alone lists', async () => {
    const field = ada.getByRole('searchbox', { name: 'Search every document you may read' })
    await ada.getByRole('combobox', { name: 'Collection' }).selectOption({ label: name })
    await expect(ada.getByRole('link', { name: title })).toBeVisible()
    await field.fill('')
    await expect(ada.getByRole('status')).toHaveText('1 result')
    await ada.getByRole('button', { name: 'Created by me' }).click()
    await expect(ada.getByRole('link', { name: title })).toBeVisible()
  })

  await test.step('another member never finds what she may not read', async () => {
    await bruno.goto(`/search?words=${own}`)
    await expect(bruno.getByRole('status')).toHaveText('0 results')
    await expect(bruno.getByText(new RegExp(`Nothing found for “${own}”`))).toBeVisible()
  })

  await test.step('the palette finds it by part of its title and opens it, by keyboard', async () => {
    await ada.goto('/')
    await expect(ada.getByRole('button', { name: 'Search or jump to…' })).toBeVisible()
    await ada.keyboard.press('Control+k')
    const palette = ada.getByRole('dialog', { name: 'Command palette' })
    await expect(palette.getByRole('searchbox')).toBeFocused()
    await ada.keyboard.type(own)
    await expect(palette.getByRole('option', { name: new RegExp(title) })).toBeVisible()
    await expect(
      palette.getByRole('option', { name: `Search every document for “${own}”` }),
    ).toBeVisible()
    await accessible(ada)
    await ada.keyboard.press('Enter')
    await expect(ada.getByRole('heading', { level: 1, name: title })).toBeVisible()
  })

  await test.step('the palette offers the full search for what was typed', async () => {
    await ada.getByRole('button', { name: 'Search or jump to…' }).click()
    await ada.keyboard.type(own)
    await ada
      .getByRole('dialog', { name: 'Command palette' })
      .getByRole('option', { name: `Search every document for “${own}”` })
      .click()
    await expect(ada).toHaveURL(/\/search\?/)
    await expect(ada.getByRole('link', { name: title })).toBeVisible()
  })
})
