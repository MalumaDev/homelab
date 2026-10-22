// S5a's exit (docs/plans/s5-working-together.md, step 10), as members walk it in their own browsers: a reader
// comments on a passage and mentions a writer; the writer, told on the bell, replies, reacts, writes around the
// passage and then deletes it, and the thread stays, detached; the writer mentions the reader in the text; the
// reader reads the bell and marks it read, opens the writer's card and follows the document. On every browser and
// size of playwright.config.ts, with an accessibility check and no content security policy violation.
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

const add = async (page: Page, name: string): Promise<void> => {
  await page.getByRole('combobox', { name: 'Add people or groups' }).first().fill(name)
  await page.getByRole('option', { name }).click()
}

// A document's page, open and connected.
const opened = async (page: Page, address: string) => {
  await page.goto(address)
  // Fifteen seconds under the whole suite (task-90).
  await expect(page.getByText(/^(Saved|Read-only)$/)).toBeVisible({ timeout: 15_000 })
  return page.getByRole('textbox', { name: 'Document', exact: true })
}

// The words selected in the text, as a member does with the mouse.
const select = async (text: Locator, words: string): Promise<void> => {
  await text.evaluate((element, wanted) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      const at = node.textContent?.indexOf(wanted) ?? -1
      if (at < 0) continue
      const range = document.createRange()
      range.setStart(node, at)
      range.setEnd(node, at + wanted.length)
      const selection = document.getSelection()
      selection?.removeAllRanges()
      selection?.addRange(range)
      return
    }
    throw new Error(`no "${wanted}" in the text`)
  }, words)
}

// The member's bell, by its name, which says how many are unread.
const bell = (page: Page) => page.getByRole('button', { name: /^Notifications/ })

it('AC-E-01-1 AC-E-02-1 AC-E-04-1 AC-E-05-1 AC-E-07-1 AC-E-09-1 AC-E-10-1 AC-E-15-1 a reader and a writer working together on one document', async ({
  member,
}, testInfo) => {
  // Eight steps in three browsers: about 90 s on WebKit under the whole suite, so 180 s (owner, 2026-10-22; task-103).
  it.setTimeout(180_000)
  const name = `Together ${testInfo.project.name} ${Date.now()}`
  let collectionAddress = ''
  // Its own title: every browser's run shares the server and its members, and so their bells.
  const title = `Release ${testInfo.project.name} ${Date.now()}`
  const grace = await member('Grace Example')
  const dora = await member('Dora Example')
  const ada = await member('Ada Example')

  await it.step('the administrator makes the collection: staff read, editors edit', async () => {
    await newCollection(grace)
    await grace.getByLabel('Name').fill(name)
    await grace.getByRole('radiogroup', { name: 'Kind' }).getByText('Shared').click()
    await add(grace, 'staff')
    await grace.getByLabel('Access for people added').selectOption('edit')
    await add(grace, 'editors')
    await grace.getByRole('button', { name: 'Create collection' }).click()
    collectionAddress = await created(grace, name)
  })

  let address = ''
  await it.step('a writer writes a document', async () => {
    await dora.goto(collectionAddress)
    await dora.getByLabel('Title').fill(title)
    await dora.keyboard.press('Enter')
    await expect(dora.getByRole('heading', { level: 1, name: title })).toBeVisible()
    address = new URL(dora.url()).pathname
    const text = await opened(dora, address)
    await text.focus()
    await dora.keyboard.type('Tag the release with the version.')
    await expect(dora.getByText('Saved')).toBeVisible()
  })

  await it.step(
    'the reader comments on a passage, mentioning the writer, and on the whole document',
    async () => {
      const text = await opened(ada, address)
      // Read-only is told as soon as the ticket is known, before the text has arrived.
      await expect(text).toContainText('Tag the release')
      await select(text, 'Tag the release')
      await ada
        .getByRole('toolbar', { name: 'Selection' })
        .getByRole('button', { name: 'Comment' })
        .click()
      const rail = ada.getByRole('complementary', { name: 'Comments' })
      await expect(rail.getByText('Tag the release', { exact: true })).toBeVisible()
      const field = rail.getByRole('textbox', { name: 'Comment on the selection' })
      await expect(field).toBeFocused()
      await field.pressSequentially('Which version, @Dor')
      await ada.getByRole('option', { name: 'Dora Example' }).click()
      await rail.getByRole('button', { name: 'Comment', exact: true }).click()
      const thread = rail.getByRole('article', { name: 'Thread by Ada Example' }).first()
      await expect(thread.getByText('@Dora Example')).toBeVisible()
      await expect(text.locator('.comment-anchor')).toHaveText('Tag the release')
      await rail
        .getByRole('textbox', { name: 'Comment on the whole document' })
        .fill('Looks right.')
      await rail.getByRole('button', { name: 'Comment', exact: true }).click()
      await expect(rail.getByText('On the whole document')).toBeVisible()
      await accessible(ada)
    },
  )

  await it.step('the writer is told on the bell, opens it, replies and reacts', async () => {
    await dora.reload()
    await expect(bell(dora)).toHaveAccessibleName(/^Notifications, \d+ unread$/, {
      timeout: 15_000,
    })
    await bell(dora).click()
    const panel = dora.getByRole('dialog', { name: 'Notifications' })
    const told = panel.getByRole('listitem').filter({ hasText: title })
    await expect(told).toHaveText(new RegExp(`^Unread: Ada Example mentioned you in ${title}`))
    await accessible(dora)
    await told.getByRole('link', { name: title }).click()
    await bell(dora).click()
    await expect(told).not.toContainText('Unread')
    await dora.keyboard.press('Escape')
    await expect(dora.getByText(/^Saved$/)).toBeVisible({ timeout: 15_000 })
    await dora.getByRole('button', { name: /^Comments \d+$/ }).click()
    const rail = dora.getByRole('complementary', { name: 'Comments' })
    const thread = rail.getByRole('article').filter({ hasText: 'Which version' })
    await thread.getByRole('textbox', { name: 'Reply to Ada Example' }).fill('The next minor one.')
    await thread.getByRole('button', { name: 'Reply' }).click()
    await expect(thread.getByText('The next minor one.')).toBeVisible()
    await thread.getByRole('button', { name: 'Like' }).first().click()
    await expect(thread.getByRole('button', { name: 'Like, 1: Dora Example' })).toBeVisible()
  })

  await it.step(
    'the writer writes before the passage, then deletes it: the thread stays, detached',
    async () => {
      const text = dora.getByRole('textbox', { name: 'Document', exact: true })
      const anchor = text.locator('.comment-anchor')
      await expect(anchor).toHaveText('Tag the release')
      await text.focus()
      await dora.keyboard.press('Control+Home')
      await dora.keyboard.type('Please: ')
      await expect(anchor).toHaveText('Tag the release')
      await select(text, 'Tag the release')
      await dora.keyboard.press('Backspace')
      const rail = dora.getByRole('complementary', { name: 'Comments' })
      await expect(
        rail.getByText('The passage was removed; the comment stays on the document.'),
      ).toBeVisible()
      await expect(anchor).toHaveCount(0)
      await accessible(dora)
    },
  )

  await it.step('the writer mentions the reader in the text, and leaves', async () => {
    const text = dora.getByRole('textbox', { name: 'Document', exact: true })
    await text.focus()
    await dora.keyboard.press('Control+End')
    await dora.keyboard.type(' Ask @Ad')
    await dora
      .getByRole('listbox', { name: 'People' })
      .getByRole('option', { name: 'Ada Example' })
      .click()
    await expect(text.locator('[data-type="mention"]')).toHaveText('@Ada Example')
    await expect(dora.getByText('Saved')).toBeVisible()
    // The last one to leave leaves a version, which tells the mention (FR-D-02, FR-E-06).
    await dora.goto('/')
  })

  await it.step('the reader reads the bell and marks it all read', async () => {
    const panel = ada.getByRole('dialog', { name: 'Notifications' })
    const told = panel.getByRole('listitem').filter({ hasText: title })
    // The version that tells the mention is recorded once the writer has left (FR-D-02).
    await expect(async () => {
      await ada.goto('/')
      await signedIn(ada)
      await bell(ada).click()
      await expect(told).toHaveCount(2, { timeout: 1000 })
    }).toPass({ timeout: 20_000 })
    await expect(told.filter({ hasText: `Dora Example mentioned you in ${title}` })).toHaveCount(1)
    await expect(told.filter({ hasText: `Dora Example commented on ${title}` })).toHaveCount(1)
    // Read or not: another browser's run, as the same member, may have marked them already.
    await panel.getByRole('button', { name: 'Mark all as read' }).click()
    await expect(told.filter({ hasText: 'Unread' })).toHaveCount(0)
    await ada.keyboard.press('Escape')
  })

  await it.step('the reader opens the writer’s card and follows the document', async () => {
    await opened(ada, address)
    await ada.getByRole('button', { name: /^Comments \d+$/ }).click()
    const rail = ada.getByRole('complementary', { name: 'Comments' })
    await rail.getByRole('button', { name: 'Dora Example' }).first().click()
    const card = ada.getByRole('dialog', { name: 'Details: Dora Example' })
    await expect(card).toContainText('dora@example.test')
    await expect(card).toContainText('staff, editors')
    await expect(card).toContainText('Writer')
    await accessible(ada)
    await ada.keyboard.press('Escape')
    await expect(card).toBeHidden()
    // At 360 px the comments are a sheet over the page: closed first, as a member does.
    await rail.getByRole('button', { name: 'Close panel' }).click()
    await ada.getByRole('button', { name: 'More actions' }).click()
    await ada.getByRole('menuitem', { name: 'Follow changes' }).click()
    await ada.getByRole('button', { name: 'More actions' }).click()
    await expect(ada.getByRole('menuitem', { name: 'Stop following' })).toBeVisible()
    await ada.keyboard.press('Escape')
  })
})
