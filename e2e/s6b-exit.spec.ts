// S6b's exit (docs/plans/s6-finding.md, S6b step 7): inside a document, its outline follows the reading and goes to a
// heading, its words are found and replaced, and its previous and next sibling are offered; a compact layout is
// remembered; an editor links to a document by "@" and part of its title, never one they may not read, and the link
// opens it; a document lists the documents linking to it that the member may read, never another. On every browser
// and size, with an accessibility check and no content security policy violation.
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

// Lines pasted where the cursor is, each a paragraph, through the editor's own paste (ProseMirror's `pasteText`,
// which Tiptap's element holds): typed one by one, 90 lines passed the test's time on WebKit under the full gate,
// and Firefox ignores a paste event made by a script (task-105.16).
const pasted = async (page: Page, lines: readonly string[]): Promise<void> =>
  page.getByRole('textbox', { name: 'Document' }).evaluate((element, text) => {
    const held: unknown = Reflect.get(element, 'editor')
    const view: unknown =
      typeof held === 'object' && held !== null ? Reflect.get(held, 'view') : undefined
    if (typeof view !== 'object' || view === null) throw new Error('no editor on the text')
    const paste: unknown = Reflect.get(view, 'pasteText')
    if (typeof paste !== 'function') throw new Error('no paste on the editor')
    Reflect.apply(paste, view, [text])
  }, lines.join('\n'))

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
    for (const [index, heading] of [
      'Before tagging',
      'Steps',
      'If something goes wrong',
    ].entries()) {
      await page.keyboard.type(`## ${heading}`)
      await page.keyboard.press('Enter')
      await pasted(page, words)
      // In, then the cursor at the text's end, where the next heading goes.
      await expect(page.getByText('Line 29 of the steps.')).toHaveCount(index + 1)
      await page.keyboard.press('ControlOrMeta+End')
      await page.keyboard.press('Enter')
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

// A personal collection made from the sidebar: its address.
const collectionOf = async (page: Page, name: string): Promise<string> => {
  await newCollection(page)
  await page.getByLabel('Name').fill(name)
  await page.getByRole('button', { name: 'Create collection' }).click()
  return created(page, name)
}

// The documents linking to the one at `address`, once the bar counts `count` of them (written as each linking document
// is indexed, within seconds): the links of its rail, opened once the document is ready.
const linkedFrom = async (page: Page, address: string, title: string, count: number) => {
  const button = page.getByRole('button', { name: /^Linked from/ })
  await expect(async () => {
    await page.goto(address)
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
    await expect(button).toHaveText(`Linked from ${String(count)}`, { timeout: 2000 })
  }).toPass({ timeout: 30_000 })
  // Ready: stored for an editor, read-only for a reader.
  await expect(page.getByText(/^(Saved|Read-only)$/)).toBeVisible({ timeout: 15_000 })
  await button.click()
  const rail = page.getByRole('complementary', { name: 'Linked from' })
  await expect(rail).toBeVisible()
  return rail.getByRole('link')
}

// A link by "@" to the document titled `title`, chosen from the list offered for `own`, which never offers `hidden`.
const linkTo = async (page: Page, own: string, title: string, hidden: string): Promise<void> => {
  await page.getByRole('textbox', { name: 'Document' }).click()
  await page.keyboard.type(`See @${own}`)
  const list = page.getByRole('listbox', { name: 'People and documents' })
  const offered = list.getByRole('option', { name: `${title} document` })
  await expect(offered).toBeVisible()
  // The list as the server answered, the one not readable never in it.
  await expect(list.getByRole('option', { name: new RegExp(hidden) })).toHaveCount(0)
  // Chosen by the keys the editor drives the list with: on WebKit under the full gate a click on the option at
  // times never returned (task-110); the click itself is the stories' (`DocumentLinked`).
  const names = await list.getByRole('option').allTextContents()
  for (let step = names.findIndex((name) => name.startsWith(title)); step > 0; step--)
    await page.keyboard.press('ArrowDown')
  await expect(offered).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('Enter')
  await expect(list).toBeHidden()
  await expect(
    page.getByRole('textbox', { name: 'Document' }).getByRole('link', { name: title }),
  ).toBeVisible()
  await expect(page.getByText('Saved')).toBeVisible({ timeout: 15_000 })
}

// Each member in a browser of their own, as the project sets it up.
const it = test.extend<{ readonly member: (account: string) => Promise<Page> }>({
  member: async ({ browser, watch }, provide, testInfo) => {
    const { baseURL, viewport, userAgent } = testInfo.project.use
    await provide(async (account) => {
      const context = await browser.newContext({
        ...(baseURL === undefined ? {} : { baseURL }),
        ...(viewport === undefined ? {} : { viewport }),
        ...(userAgent === undefined ? {} : { userAgent }),
      })
      await watch(context)
      const page = await context.newPage()
      await page.goto('/')
      await page.getByRole('button', { name: account }).click()
      await signedIn(page)
      return page
    })
  },
})

// Two tests in their order, each within its own time (WebKit at desktop size, under the full gate, took more than one
// test's time for both): the second starts from what the first made.
it.describe('links by @ and the documents linking to one', () => {
  it.describe.configure({ mode: 'serial' })
  // A word only this run writes, as every project shares the server.
  const own = `zq${Array.from({ length: 10 }, () => 'abcdefghijklmnopqrstuvwxyz'.charAt(Math.floor(Math.random() * 26))).join('')}`
  const target = `Target ${own}`
  const hidden = `Hidden ${own}`
  const made = { brunos: '', guides: '', target: '' }

  it('AC-F-13-1 an editor links by @ to documents she may read, never to one she may not; the link opens it', async ({
    member,
  }) => {
    it.slow()
    const ada = await member('Ada Example')
    const bruno = await member('Bruno Example')
    made.brunos = await collectionOf(bruno, `Bruno ${own}`)
    await newDocument(bruno, made.brunos, hidden)
    made.guides = await collectionOf(ada, `Guides ${own}`)
    await newDocument(ada, made.guides, target)
    made.target = new URL(ada.url()).pathname
    for (const title of [`Alpha ${own}`, `Beta ${own}`]) {
      await newDocument(ada, made.guides, title)
      await linkTo(ada, own, target, hidden)
    }
    await accessible(ada)
    await ada.getByRole('textbox', { name: 'Document' }).getByRole('link', { name: target }).click()
    await expect(ada.getByRole('heading', { level: 1, name: target })).toBeVisible()
  })

  it('AC-F-14-1 a document lists those linking to it that the member may read, never another', async ({
    member,
  }) => {
    it.slow()
    const ada = await member('Ada Example')
    const bruno = await member('Bruno Example')

    await it.step(
      'a member who may read the document links to it from a document of his own',
      async () => {
        await ada.goto(made.guides)
        await ada.getByRole('button', { name: 'Invite' }).click()
        await ada.getByRole('combobox', { name: 'Add people or groups' }).first().fill('Bruno')
        await ada.getByRole('option', { name: 'Bruno Example' }).click()
        await expect(ada.getByRole('dialog').getByText('Waiting for an answer')).toBeVisible()
        await bruno.goto('/')
        await bruno
          .getByRole('listitem')
          .filter({ hasText: `invites you to read Guides ${own}` })
          .getByRole('button', { name: 'Accept' })
          .click()
        await bruno.goto(made.brunos)
        await bruno.getByRole('link', { name: hidden }).click()
        await expect(bruno.getByRole('heading', { level: 1, name: hidden })).toBeVisible()
        await expect(bruno.getByText('Saved')).toBeVisible({ timeout: 15_000 })
        await linkTo(bruno, own, target, `Nothing ${own}`)
      },
    )

    await it.step(
      'the document lists those linking to it each member may read, never another',
      async () => {
        await expect(await linkedFrom(ada, made.target, target, 2)).toHaveText([
          `Alpha ${own}`,
          `Beta ${own}`,
        ])
        await accessible(ada)
        await expect(await linkedFrom(bruno, made.target, target, 3)).toHaveText([
          `Alpha ${own}`,
          `Beta ${own}`,
          hidden,
        ])
      },
    )
  })
})
