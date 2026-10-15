// S3a's exit (docs/plans/s3a-editor-realtime.md, step 12), as four members walk it in their own browsers: two
// writers type in the same paragraph at once, one closes the page and opens it again, a reader reads along, and
// a collection administrator takes a writer's edit right while she types; on every browser and size of
// playwright.config.ts, by keyboard, with an accessibility check and no content security policy violation.
import { AxeBuilder } from '@axe-core/playwright'
import { expect, type Locator, type Page } from '@playwright/test'
import { test as base } from './policy.ts'

const accessible = async (page: Page): Promise<void> => {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(result.violations.map((violation) => violation.id)).toEqual([])
}

// Each member in a browser of their own, as the project sets it up.
const it = base.extend<{ readonly member: (account: string) => Promise<Page> }>({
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
      await expect(page.getByRole('heading', { name: 'Your collections' })).toBeVisible()
      return page
    })
  },
})

const add = async (page: Page, name: string, option: string): Promise<void> => {
  await page.getByRole('combobox', { name: 'Add people or groups' }).first().fill(name)
  await page.getByRole('option', { name: option }).click()
}

// The document's text, without the other people's cursors and names the editor draws among it (FR-C-04).
const written = async (text: Locator): Promise<string> =>
  text.evaluate((element) => {
    const copy = element.cloneNode(true)
    if (!(copy instanceof HTMLElement)) return ''
    for (const caret of copy.querySelectorAll('.collaboration-carets__caret')) caret.remove()
    return copy.textContent
  })

// The caret at the start or the end of the text's first paragraph, by a click at its top-left or bottom-right
// corner: its true ends even where it wraps at 360 px.
const at = async (text: Locator, where: 'start' | 'end'): Promise<void> => {
  const paragraph = text.locator('p').first()
  const box = await paragraph.boundingBox()
  if (box === null) throw new Error('no paragraph to click')
  await paragraph.click({
    position: where === 'start' ? { x: 1, y: 2 } : { x: box.width - 2, y: box.height - 2 },
  })
}

// A document's page, open and connected.
const opened = async (page: Page, address: string) => {
  await page.goto(address)
  // Fifteen seconds, not five: under the whole suite a slow disk holds SQLite's commits, which stop the server
  // for hundreds of milliseconds at a time, and the first acknowledgement waits (owner, 2026-10-14; task-90).
  await expect(page.getByText(/^(Saved|Read-only)$/)).toBeVisible({ timeout: 15_000 })
  return page.getByRole('textbox', { name: 'Document' })
}

it('AC-C-03-1 AC-C-05-1 AC-C-12-1 two writers, a reader and a collection administrator in one document', async ({
  member,
}, testInfo) => {
  // Four browsers in one test, as S2a's exit.
  it.slow()
  const name = `Handover ${testInfo.project.name} ${Date.now()}`
  const grace = await member('Grace Example')
  const dora = await member('Dora Example')
  const ada = await member('Ada Example')
  const bruno = await member('Bruno Example')

  await it.step('the administrator makes the collection with its roles', async () => {
    await grace.getByLabel('Name').fill(name)
    await grace.getByRole('radiogroup', { name: 'Kind' }).getByText('Shared').click()
    await add(grace, 'staff', 'staff')
    await grace.getByLabel('Access for people added').selectOption('edit')
    await add(grace, 'editors', 'editors')
    await grace.getByLabel('Access for people added').selectOption('admin')
    await add(grace, 'Bruno', 'Bruno Example')
    await grace.getByRole('button', { name: 'Create collection' }).click()
    await expect(grace.getByRole('main').getByRole('link', { name })).toBeVisible()
  })

  let address = ''
  await it.step('a writer starts a document', async () => {
    await dora.reload()
    await dora.getByRole('main').getByRole('link', { name }).click()
    await dora.getByLabel('Title').fill('Plan')
    await dora.keyboard.press('Enter')
    await expect(dora.getByRole('heading', { level: 1, name: 'Plan' })).toBeVisible()
    await expect(dora.getByText('Saved')).toBeVisible({ timeout: 15_000 })
    address = new URL(dora.url()).pathname
    const text = dora.getByRole('textbox', { name: 'Document' })
    await text.focus()
    await dora.keyboard.type('the middle')
    await expect(dora.getByText('Saved')).toBeVisible()
  })

  await it.step(
    'two writers type in the same paragraph at once, and see the same text',
    async () => {
      const theirs = await opened(grace, address)
      await expect(theirs).toContainText('the middle')
      const mine = dora.getByRole('textbox', { name: 'Document' })
      // One at the paragraph's start, one at its end, placed by a click: Home and End do not land the same
      // in every browser. Then both type at once.
      await at(mine, 'start')
      await at(theirs, 'end')
      await Promise.all([
        dora.keyboard.type('Dora writes ', { delay: 30 }),
        grace.keyboard.type(' and Grace too', { delay: 30 }),
      ])
      const both = 'Dora writes the middle and Grace too'
      await expect.poll(async () => written(mine), { timeout: 1000 }).toBe(both)
      await expect.poll(async () => written(theirs), { timeout: 1000 }).toBe(both)
      await accessible(grace)
    },
  )

  await it.step('closed without saving and opened again, every change is there', async () => {
    await expect(dora.getByText('Saved')).toBeVisible()
    const again = await dora.context().newPage()
    await dora.close()
    const text = await opened(again, address)
    await expect.poll(async () => written(text)).toBe('Dora writes the middle and Grace too')
    await it.step('a reader reads along, with nothing to change', async () => {
      const read = await opened(ada, address)
      await expect.poll(async () => written(read)).toBe('Dora writes the middle and Grace too')
      await expect(read).toHaveAttribute('aria-readonly', 'true')
      await accessible(ada)
    })

    await it.step(
      'a collection administrator takes the writer’s edit right while she types',
      async () => {
        await at(text, 'end')
        await again.keyboard.type('.')
        await expect(again.getByText('Saved')).toBeVisible()
        await opened(bruno, address)
        await bruno.getByRole('button', { name: 'Permissions' }).click()
        const dialog = bruno.getByRole('dialog')
        await dialog
          .getByRole('radiogroup', { name: 'Who can edit' })
          .getByText('Only these people and groups')
          .click()
        // Only the collection administrator himself, who edits by his role: the writer is left out.
        await add(bruno, 'Bruno', 'Bruno Example')
        await dialog.getByRole('button', { name: 'Save' }).click()
        await expect(dialog).toBeHidden()
        await again.keyboard.type(' Too late')
        await expect(
          again.getByText(
            'You can no longer edit this document: what you typed since was not saved.',
          ),
        ).toBeVisible()
        await accessible(again)
        // What she typed after reaches no one.
        await expect
          .poll(async () => written(ada.getByRole('textbox', { name: 'Document' })))
          .toBe('Dora writes the middle and Grace too.')
      },
    )
  })
})
