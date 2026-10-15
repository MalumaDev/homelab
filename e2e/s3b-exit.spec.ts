// S3b's exit (docs/plans/s3b-git-collections.md, step 12), as members walk it in their own browsers: an
// administrator makes a git collection; two writers type in the same paragraph at once; the page is closed and
// opened again, and the version is a commit; a file changed outside the system is brought in; the same words
// changed outside while a writer types are told and resolved by keyboard; the repository, cloned, is read with git
// alone. On every browser and size of playwright.config.ts, with an accessibility check and no content security
// policy violation. Against the container image the data directory is out of reach, so the test is skipped there.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { AxeBuilder } from '@axe-core/playwright'
import { expect, type Locator, type Page } from '@playwright/test'
import { test as base } from './policy.ts'

const accessible = async (page: Page): Promise<void> => {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(result.violations.map((violation) => violation.id)).toEqual([])
}

const git = (dir: string, ...args: readonly string[]): string =>
  execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8' }).trim()

const sockets = new Map<string, number>()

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
      // Every connection to the real-time server, to see that a page opens one (the S3b step 12 defect).
      page.on('websocket', () => {
        sockets.set(account, (sockets.get(account) ?? 0) + 1)
      })
      await page.goto('/')
      await page.getByRole('button', { name: account }).click()
      await expect(page.getByRole('heading', { name: 'Your collections' })).toBeVisible()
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

// The caret at the start or the end of the text's first paragraph, by a click at its corners.
const at = async (text: Locator, where: 'start' | 'end'): Promise<void> => {
  const paragraph = text.locator('p').first()
  const box = await paragraph.boundingBox()
  if (box === null) throw new Error('no paragraph to click')
  await paragraph.click({
    position: where === 'start' ? { x: 1, y: 2 } : { x: box.width - 2, y: box.height - 2 },
  })
}

const opened = async (page: Page, address: string) => {
  await page.goto(address)
  // Fifteen seconds, not five: under the whole suite a slow disk holds SQLite's commits, which stop the server
  // for hundreds of milliseconds at a time, and the first acknowledgement waits (owner, 2026-10-14; task-90).
  await expect(page.getByText(/^(Saved|Read-only)$/)).toBeVisible({ timeout: 15_000 })
  return page.getByRole('textbox', { name: 'Document' })
}

// A button pressed from the keyboard: focused, then Enter.
const press = async (button: Locator): Promise<void> => {
  await button.focus()
  await button.press('Enter')
}

it('AC-B-02-1 AC-C-03-1 AC-C-05-1 AC-C-06-1 a git collection, from its first commit to a repository read with git', async ({
  member,
}, testInfo) => {
  const dataDir = process.env['E2E_DATA_DIR']
  it.skip(
    process.env['E2E_TARGET'] === 'image' || dataDir === undefined,
    'the container’s data directory is out of the test’s reach',
  )
  it.slow()
  const name = `Repository ${testInfo.project.name} ${Date.now()}`
  const grace = await member('Grace Example')
  const dora = await member('Dora Example')

  let repository = ''
  await it.step('the administrator makes a git collection', async () => {
    await grace.getByLabel('Name').fill(name)
    await grace.getByRole('radiogroup', { name: 'Kind' }).getByText('Shared').click()
    await grace.getByRole('radiogroup', { name: 'Storage' }).getByText('Git repository').click()
    // The access chosen first, for the people added after it.
    await grace.getByLabel('Access for people added').selectOption('edit')
    // Chosen by keyboard, as the exit asks; touch is people-field.spec.ts's (task-89).
    const people = grace.getByRole('combobox', { name: 'Add people or groups' }).first()
    await people.fill('editors')
    await expect(grace.getByRole('option', { name: 'editors' })).toBeVisible()
    await people.press('ArrowDown')
    await people.press('Enter')
    await expect(grace.getByRole('listbox')).toBeHidden()
    await grace.getByRole('button', { name: 'Create collection' }).click()
    const link = grace.getByRole('main').getByRole('link', { name })
    await expect(link).toBeVisible()
    const id = (await link.getAttribute('href'))?.split('/').at(-1) ?? ''
    repository = join(dataDir ?? '', 'repositories', id)
    expect(git(repository, 'log', '--format=%s')).toBe('Create the collection')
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

  const both = 'Dora writes the middle and Grace too'
  await it.step(
    'two writers type in the same paragraph at once, and see the same text',
    async () => {
      const theirs = await opened(grace, address)
      await expect(theirs).toContainText('the middle')
      const mine = dora.getByRole('textbox', { name: 'Document' })
      await at(mine, 'start')
      await at(theirs, 'end')
      await Promise.all([
        dora.keyboard.type('Dora writes ', { delay: 30 }),
        grace.keyboard.type(' and Grace too', { delay: 30 }),
      ])
      await expect.poll(async () => written(mine), { timeout: 1000 }).toBe(both)
      await expect.poll(async () => written(theirs), { timeout: 1000 }).toBe(both)
      await expect(dora.getByText('Saved')).toBeVisible()
      await expect(grace.getByText('Saved')).toBeVisible()
      // One connection each, kept: a second, opened as the page starts, closed the first a second later, and a
      // member alone left a version on the way.
      expect([sockets.get('Dora Example'), sockets.get('Grace Example')]).toEqual([1, 1])
    },
  )

  const file = () => join(repository, 'docs', 'Plan.md')
  await it.step(
    'everyone leaves: the versions are commits naming both, and opened again it is all there',
    async () => {
      await dora.goto('/')
      await grace.goto('/')
      // Each version names who changed it since the one before; a page that reconnects alone leaves a version of
      // its own on the way (FR-D-02), so both writers are named across the commits of their edits. Read from the
      // history, not the working tree, which is written before its commit.
      const named = () =>
        git(
          repository,
          'log',
          '--grep=^Edit: Plan$',
          '--format=%an %(trailers:key=Co-authored-by,valueonly)',
        )
      await expect
        .poll(named, { timeout: 10_000 })
        .toMatch(/Dora Example[\s\S]*Grace Example|Grace Example[\s\S]*Dora Example/)
      expect(git(repository, 'show', 'HEAD:docs/Plan.md')).toContain(both)
      const again = await opened(dora, address)
      await expect.poll(async () => written(again)).toBe(both)
    },
  )

  const commitOutside = (from: string, to: string, message: string) => {
    writeFileSync(file(), readFileSync(file(), 'utf8').replace(from, to))
    git(repository, 'add', '--all')
    git(
      repository,
      '-c',
      'user.name=Someone Outside',
      '-c',
      'user.email=outside@example.test',
      'commit',
      '--quiet',
      '--message',
      message,
    )
  }

  await it.step('a file changed outside is brought in when its document is opened', async () => {
    await dora.goto('/')
    commitOutside('the middle', 'the very middle', 'Very')
    const text = await opened(dora, address)
    await expect.poll(async () => written(text)).toBe('Dora writes the very middle and Grace too')
  })

  await it.step(
    'the same words changed outside while the writer types: told, shown and resolved by keyboard',
    async () => {
      const text = dora.getByRole('textbox', { name: 'Document' })
      // Changed outside first, then by the writer before it is brought in: whenever that happens (on "Check now",
      // or before a version of her own), the same words were changed on both sides.
      commitOutside('Grace too', 'Grace as well', 'As well')
      await at(text, 'end')
      await dora.keyboard.type(' today')
      await expect(dora.getByText('Saved')).toBeVisible()
      await press(dora.getByRole('button', { name: 'Check for updates now' }))
      const notice = dora.getByRole('alert').filter({ hasText: 'also changed outside homelab' })
      await expect(notice).toBeVisible()
      await expect.poll(async () => written(text)).toContain('Grace too today')
      await expect.poll(async () => written(text)).toContain('Grace as well')
      await accessible(dora)
      await press(notice.getByRole('button', { name: 'Resolve' }))
      const panel = dora.getByRole('region', { name: 'Resolve the overlap' })
      await expect(panel.getByRole('group', { name: 'Changed outside' })).toContainText('as well')
      await accessible(dora)
      await press(panel.getByRole('button', { name: 'Keep theirs' }))
      await expect(panel).toBeHidden()
      await expect(notice).toBeHidden()
      await expect
        .poll(async () => written(text))
        .toBe('Dora writes the very middle and Grace as well')
    },
  )

  await it.step('the repository, cloned, read with git and a text editor alone', async () => {
    await dora.goto('/')
    await expect
      .poll(() => readFileSync(file(), 'utf8'), { timeout: 10_000 })
      .toContain('Dora writes the very middle and Grace as well')
    const copy = join(mkdtempSync(join(tmpdir(), 'homelab-e2e-clone-')), 'copy')
    execFileSync('git', ['-c', 'core.autocrlf=false', 'clone', '--quiet', repository, copy])
    const cloned = readFileSync(join(copy, 'docs', 'Plan.md'), 'utf8')
    expect(cloned).toMatch(/^---\nid: [0-9a-f-]{36}\ntitle: Plan\n/)
    expect(cloned).toContain('Dora writes the very middle and Grace as well')
    const history = git(copy, 'log', '--format=%an: %s')
    expect(history).toContain('Someone Outside: As well')
    expect(history).toContain('Create: Plan')
    expect(`${cloned}\n${history}`).not.toMatch(/editors|permission|staff/i)
  })
})
