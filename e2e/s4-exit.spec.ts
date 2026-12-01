// S4's exit (docs/plans/s4-history-audit.md, step 10), as members walk it in their own browsers: a document
// edited by two members, in a database collection and in a git collection; its history opened, two versions
// compared and the first restored by keyboard, every later version kept; then an administrator finds the restore
// in the audit by its action and day, and exports what the filters show. On every browser and size of
// playwright.config.ts, with an accessibility check and no content security policy violation.
import { readFileSync } from 'node:fs'
import { AxeBuilder } from '@axe-core/playwright'
import { expect, type Locator, type Page } from '@playwright/test'
import { signedIn, newCollection, created } from './home.ts'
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
      await signedIn(page)
      return page
    })
  },
})

// The document's text, without the other people's cursors and names the editor draws among it (FR-C-04).
const written = async (text: Locator): Promise<string> =>
  text.evaluate((element) => {
    const copy = element.cloneNode(true)
    if (!(copy instanceof HTMLElement)) return ''
    for (const caret of copy.querySelectorAll('.collaboration-carets__caret')) caret.remove()
    return copy.textContent
  })

// A document opened by an editor: ready once it says Saved. Until its ticket arrives, for seconds in a git
// collection while what changed outside is brought in, it says Opening… and takes no typing (AC-C-09-3).
const opened = async (page: Page, address: string) => {
  await page.goto(address)
  // Fifteen seconds under the whole suite (task-90).
  await expect(page.getByText(/^Saved$/)).toBeVisible({ timeout: 15_000 })
  return page.getByRole('textbox', { name: 'Document' })
}

// A button pressed from the keyboard: focused, then Enter.
const press = async (button: Locator): Promise<void> => {
  await button.focus()
  await button.press('Enter')
}

// How many versions the document has, as the member's own browser reads its history.
const versions = async (page: Page, documentId: string): Promise<number> => {
  const answer = await page.request.get(`/api/documents/${documentId}/versions`)
  const body: unknown = await answer.json()
  const list: unknown =
    typeof body === 'object' && body !== null ? Reflect.get(body, 'versions') : undefined
  return Array.isArray(list) ? list.length : 0
}

for (const storage of ['Database', 'Git repository'] as const)
  it(`AC-D-03-1 AC-D-04-1 AC-D-05-1 AC-D-11-1 a history compared and restored by keyboard, in a ${storage.toLowerCase()} collection`, async ({
    member,
  }, testInfo) => {
    it.slow()
    const name = `History ${storage} ${testInfo.project.name} ${Date.now()}`
    let collectionAddress = ''
    const grace = await member('Grace Example')
    const dora = await member('Dora Example')

    await it.step('the administrator makes the collection editors edit', async () => {
      await newCollection(grace)
      await grace.getByLabel('Name').fill(name)
      await grace.getByRole('radiogroup', { name: 'Kind' }).getByText('Shared').click()
      await grace.getByRole('radiogroup', { name: 'Storage' }).getByText(storage).click()
      await grace.getByLabel('Access for people added').selectOption('edit')
      const people = grace.getByRole('combobox', { name: 'Add people or groups' }).first()
      await people.fill('editors')
      await expect(grace.getByRole('option', { name: 'editors' })).toBeVisible()
      await people.press('ArrowDown')
      await people.press('Enter')
      await expect(grace.getByRole('listbox')).toBeHidden()
      await grace.getByRole('button', { name: 'Create collection' }).click()
      collectionAddress = await created(grace, name)
    })

    let address = ''
    let documentId = ''
    await it.step(
      'a writer writes, leaves, and the administrator adds to it: two versions',
      async () => {
        await dora.goto(collectionAddress)
        await dora.getByLabel('Title').fill('Plan')
        await dora.keyboard.press('Enter')
        await expect(dora.getByRole('heading', { level: 1, name: 'Plan' })).toBeVisible()
        address = new URL(dora.url()).pathname
        documentId = address.split('/').at(-1) ?? ''
        const text = await opened(dora, address)
        await text.focus()
        await dora.keyboard.type('First words.')
        await expect.poll(async () => written(text)).toBe('First words.')
        await expect(dora.getByText('Saved')).toBeVisible()
        // The last one to leave a document leaves a version (FR-D-02).
        await dora.goto('/')
        await expect.poll(async () => versions(dora, documentId), { timeout: 15_000 }).toBe(1)
        const theirs = await opened(grace, address)
        await theirs.press('End')
        await grace.keyboard.press('Enter')
        await grace.keyboard.type('Second words.')
        await expect(grace.getByText('Saved')).toBeVisible()
        await grace.goto('/')
        await expect.poll(async () => versions(dora, documentId), { timeout: 15_000 }).toBe(2)
      },
    )

    await it.step('the writer compares the two and restores the first, by keyboard', async () => {
      const text = await opened(dora, address)
      await press(dora.getByRole('button', { name: 'More actions' }))
      await press(dora.getByRole('menuitem', { name: 'History…' }))
      const dialog = dora.getByRole('dialog', { name: 'History: Plan' })
      const list = dialog.getByRole('radiogroup', { name: 'Versions' })
      await expect(list).toContainText('Current (2) · Grace Example')
      await expect(list).toContainText('1 · Dora Example')
      const difference = dialog.getByRole('region', { name: 'Version 1 compared with 2' })
      await expect(difference.locator('ins')).toContainText('Second words.')
      await accessible(dora)
      await press(dialog.getByRole('button', { name: 'Restore version 1' }))
      const question = dialog.getByRole('alert')
      await expect(question).toContainText('It is recorded as version 3')
      await expect(question.getByRole('button', { name: 'Restore' })).toBeFocused()
      await dora.keyboard.press('Enter')
      await expect(dialog.getByRole('status').filter({ hasText: 'restored' })).toHaveText(
        'Version 1 restored as version 3.',
      )
      await expect(list).toContainText('restored from version 1')
      await expect(list).toContainText('2 · Grace Example')
      await dora.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await expect.poll(async () => written(text)).toBe('First words.')
    })

    // The audit's part once: the collection's storage changes nothing there.
    if (storage === 'Git repository') return
    await it.step('the administrator finds the restore in the audit and exports it', async () => {
      await grace.getByRole('button', { name: /Grace Example/ }).click()
      await grace.getByRole('link', { name: 'Audit' }).click()
      await expect(grace.getByRole('heading', { name: 'Audit' })).toBeVisible()
      await grace.getByLabel('Action', { exact: true }).selectOption('version.restore')
      const today = new Date()
      const day = `${String(today.getFullYear())}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
      await grace.getByLabel('From', { exact: true }).fill(day)
      const entries = grace.getByRole('region', { name: 'Audit entries' })
      const row = entries
        .getByRole('row')
        .filter({ hasText: 'Dora Example' })
        .filter({ hasText: 'Plan' })
      await expect(row.first()).toContainText('Restored a version')
      await accessible(grace)
      const [download] = await Promise.all([
        grace.waitForEvent('download'),
        grace.getByRole('link', { name: 'Export as CSV' }).click(),
      ])
      const csv = readFileSync(await download.path(), 'utf8')
      expect(csv.split('\r\n')[0]).toBe('time,actor,actor id,agent,action,target,target id,outcome')
      expect(csv).toContain(`,Dora Example,`)
      expect(csv).toContain(`,version.restore,document,${documentId},done`)
      expect(csv).not.toContain('document.create')
    })
  })
