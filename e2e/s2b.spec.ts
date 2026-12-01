// S2b in a real browser (docs/plans/s2b-sharing-organising.md), on every browser and size of
// playwright.config.ts, with an accessibility check on every screen (NFR-020).
import { AxeBuilder } from '@axe-core/playwright'
import { expect, type Locator, type Page } from '@playwright/test'
import { signedIn, newCollection, created } from './home.ts'
import { test } from './policy.ts'

const accessible = async (page: Page): Promise<void> => {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(result.violations.map((violation) => violation.id)).toEqual([])
}

// The personal tree; below 900 px it is in the drawer (task-65).
const personalTree = async (page: Page): Promise<Locator> => {
  if ((page.viewportSize()?.width ?? 1280) < 900) {
    await page.getByRole('button', { name: 'Open navigation' }).click()
  }
  return page.getByRole('treegrid', { name: 'Personal' })
}

const above = async (first: Locator, second: Locator): Promise<boolean> =>
  ((await first.boundingBox())?.y ?? 0) < ((await second.boundingBox())?.y ?? 0)

// A point in the middle of a row, where a drop means onto it.
const middle = async (row: Locator) => ({
  x: 60,
  y: ((await row.boundingBox())?.height ?? 28) / 2,
})

// A point low on a row, where a drop means after it.
const bottom = async (row: Locator) => ({
  x: 40,
  y: ((await row.boundingBox())?.height ?? 28) - 3,
})

// Every project signs in as the same member in parallel; a drop is a move relative to another collection,
// so the runs do not undo each other, and the check compares only this test's two collections.
test('AC-B-22-2 a collection moves when dragged by its handle, and not when dragged by its row', async ({
  page,
}, testInfo) => {
  // Playwright's WebKit places a drop high on a row after it, about 2 runs in 30; whether real Safari does
  // is to be checked (task-71). The keyboard drag covers WebKit meanwhile (sidebar-tree.stories.tsx).
  test.fixme(testInfo.project.name.startsWith('webkit'), 'WebKit drop position, task-71')
  const stamp = `${testInfo.project.name} ${testInfo.repeatEachIndex} ${Date.now()}`
  const first = `Drag A ${stamp}`
  const second = `Drag B ${stamp}`
  await page.goto('/')
  await page.getByRole('button', { name: 'Grace Example' }).click()
  for (const name of [first, second]) {
    await newCollection(page)
    await page.getByLabel('Name').fill(name)
    await page.getByRole('button', { name: 'Create collection' }).click()
    await created(page, name)
  }
  const tree = await personalTree(page)
  const rowOf = (name: string) => tree.getByRole('row', { name })
  await expect.poll(async () => above(rowOf(first), rowOf(second))).toBe(true)

  // Pressed on its title and dragged below the other, the row stays where it is.
  await rowOf(first)
    .getByText(first)
    .dragTo(rowOf(second), { targetPosition: await bottom(rowOf(second)) })
  await expect.poll(async () => above(rowOf(first), rowOf(second))).toBe(true)

  // Dragged by its handle below the other, it moves there, and stays after a reload. Dropped low on the
  // other row.
  await rowOf(first).hover()
  // The grip the mouse drags by is not for assistive technology; it is found by its mark.
  await rowOf(first)
    .locator('[data-drag-handle]')
    .dragTo(rowOf(second), { targetPosition: await bottom(rowOf(second)) })
  await expect.poll(async () => above(rowOf(second), rowOf(first))).toBe(true)
  await accessible(page)
  await page.reload()
  const again = await personalTree(page)
  await expect
    .poll(async () =>
      above(again.getByRole('row', { name: second }), again.getByRole('row', { name: first })),
    )
    .toBe(true)
})

test('AC-A-16-1 a public link shows the document without a session, and nothing else; revoked, it says so', async ({
  page,
  browser,
  watch,
}, testInfo) => {
  const name = `Shared ${testInfo.project.name} ${Date.now()}`
  await page.goto('/')
  await page.getByRole('button', { name: 'Dora Example' }).click()
  await newCollection(page)
  await page.getByLabel('Name').fill(name)
  await page.getByRole('button', { name: 'Create collection' }).click()
  await created(page, name)
  await page.getByLabel('Title').fill('Handover')
  await page.getByRole('button', { name: 'Create document' }).click()
  await expect(page.getByRole('heading', { name: 'Handover' })).toBeVisible()

  await page.getByRole('button', { name: 'Share', exact: true }).click()
  await page.getByRole('menuitem', { name: 'Public link…' }).click()
  await page.getByRole('button', { name: 'Create public link' }).click()
  const address = await page.getByRole('textbox', { name: 'Public link address' }).inputValue()
  expect(address).toMatch(/\/s\/[\w-]{32}$/)
  await accessible(page)

  // Someone with no session, in a browser of their own.
  const { viewport } = testInfo.project.use
  const outside = await browser.newContext(viewport === undefined ? {} : { viewport })
  await watch(outside)
  const reader = await outside.newPage()
  await reader.goto(address)
  await expect(reader.getByRole('heading', { level: 1 })).toHaveText('Handover')
  await expect(reader.getByText('Shared with you to read, without signing in')).toBeVisible()
  await expect(reader.getByRole('button')).toHaveCount(0)
  await expect(reader.getByRole('navigation')).toHaveCount(0)
  await accessible(reader)

  await page.getByRole('button', { name: 'Revoke link' }).click()
  await page.getByRole('alert').getByRole('button', { name: 'Revoke link' }).click()
  await expect(page.getByRole('button', { name: 'Create public link' })).toBeVisible()
  await reader.reload()
  await expect(reader.getByRole('heading', { name: 'This link no longer works' })).toBeVisible()
  await accessible(reader)
  await outside.close()
})

test('a document moved to the trash says so, and is restored where it was', async ({
  page,
}, testInfo) => {
  const name = `Lifecycle ${testInfo.project.name} ${Date.now()}`
  // Unique: every project signs in as the same member, whose trash lists all of them.
  const title = `Old notes ${testInfo.project.name} ${Date.now()}`
  await page.goto('/')
  await page.getByRole('button', { name: 'Bruno Example' }).click()
  await newCollection(page)
  await page.getByLabel('Name').fill(name)
  await page.getByRole('button', { name: 'Create collection' }).click()
  await created(page, name)
  await page.getByLabel('Title').fill(title)
  await page.getByRole('button', { name: 'Create document' }).click()
  await expect(page.getByRole('heading', { name: title })).toBeVisible()

  await page.getByRole('button', { name: 'More actions' }).click()
  await page.getByRole('menuitem', { name: 'Move to trash' }).click()
  await expect(page.getByText(/This document is in the trash/)).toBeVisible()
  await accessible(page)
  await page.goto('/trash')
  await expect(page.getByRole('link', { name: title })).toBeVisible()
  await page.getByRole('link', { name: title }).click()
  await page.getByRole('button', { name: 'Restore' }).click()
  await expect(page.getByText(/This document is in the trash/)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Share', exact: true })).toBeVisible()
})

test('AC-B-23-1 a document dragged onto another asks first, naming it; cancelled nothing moves, confirmed it goes under it', async ({
  page,
}, testInfo) => {
  // Playwright's WebKit drop position, as for collections (task-71).
  test.fixme(testInfo.project.name.startsWith('webkit'), 'WebKit drop position, task-71')
  const stamp = `${testInfo.project.name} ${Date.now()}`
  const name = `Folders ${stamp}`
  await page.goto('/')
  await page.getByRole('button', { name: 'Dora Example' }).click()
  await newCollection(page)
  await page.getByLabel('Name').fill(name)
  await page.getByRole('button', { name: 'Create collection' }).click()
  await created(page, name)
  for (const title of [`Guide ${stamp}`, `Notes ${stamp}`]) {
    await page.getByLabel('Title').fill(title)
    await page.getByRole('button', { name: 'Create document' }).click()
    await expect(page.getByRole('heading', { name: title })).toBeVisible()
    // Back by the breadcrumb, the page's own navigation: a `goto` made while the new document's page still
    // loaded was aborted by Firefox (NS_BINDING_ABORTED, S3a step 11).
    await page.getByRole('navigation', { name: 'Breadcrumbs' }).getByRole('link', { name }).click()
  }
  const tree = await personalTree(page)
  const collection = tree.getByRole('row', { name })
  if ((await collection.getAttribute('aria-expanded')) !== 'true')
    await collection.getByRole('button', { name: /Expand/ }).click()
  const guide = tree.getByRole('row', { name: `Guide ${stamp}` })
  const notes = tree.getByRole('row', { name: `Notes ${stamp}` })

  await notes.hover()
  await notes.locator('[data-drag-handle]').dragTo(guide, { targetPosition: await middle(guide) })
  const asked = page.getByRole('alertdialog', { name: `Move Notes ${stamp} into Guide ${stamp}?` })
  await expect(asked).toBeVisible()
  await accessible(page)
  await asked.getByRole('button', { name: 'Cancel' }).click()
  await expect(asked).toBeHidden()
  await expect(notes).toHaveAttribute('aria-level', '2')

  await notes.hover()
  await notes.locator('[data-drag-handle]').dragTo(guide, { targetPosition: await middle(guide) })
  await page.getByRole('alertdialog').getByRole('button', { name: 'Move' }).click()
  await expect(guide).toHaveAttribute('data-has-child-items', 'true')
})

test('AC-B-10-2 an editor tags a document and colours the tag; it stays so after a reload', async ({
  page,
}, testInfo) => {
  const name = `Tagged ${testInfo.project.name} ${Date.now()}`
  const tag = `ops-${testInfo.project.name}-${Date.now()}`
  await page.goto('/')
  await page.getByRole('button', { name: 'Bruno Example' }).click()
  await newCollection(page)
  await page.getByLabel('Name').fill(name)
  await page.getByRole('button', { name: 'Create collection' }).click()
  await created(page, name)
  await page.getByLabel('Title').fill('Runbook')
  await page.getByRole('button', { name: 'Create document' }).click()
  await expect(page.getByRole('heading', { name: 'Runbook' })).toBeVisible()

  await page.getByRole('button', { name: 'Add tags' }).click()
  await page.getByRole('combobox', { name: 'Add a tag' }).fill(tag)
  await page.getByRole('combobox', { name: 'Add a tag' }).press('Enter')
  const chip = page.getByRole('button', { name: `Colour of the tag ${tag}` })
  await expect(chip).toBeVisible()
  await chip.click()
  await page
    .getByRole('group', { name: `Colour of the tag ${tag}` })
    .getByRole('button', { name: 'Green' })
    .click()
  await page.keyboard.press('Escape')
  await accessible(page)
  await page.reload()
  await page.getByRole('button', { name: 'Edit tags' }).click()
  await page.getByRole('button', { name: `Colour of the tag ${tag}` }).click()
  await expect(
    page
      .getByRole('group', { name: `Colour of the tag ${tag}` })
      .getByRole('button', { name: 'Green' }),
  ).toHaveAttribute('aria-pressed', 'true')
})

test('AC-B-20-2 an editor finds the rocket among every Lucide icon, colours it, and it stays after a reload', async ({
  page,
}, testInfo) => {
  const name = `Iconed ${testInfo.project.name} ${Date.now()} ${testInfo.repeatEachIndex}`
  await page.goto('/')
  await page.getByRole('button', { name: 'Bruno Example' }).click()
  await newCollection(page)
  await page.getByLabel('Name').fill(name)
  await page.getByRole('button', { name: 'Create collection' }).click()
  await created(page, name)
  await page.getByLabel('Title').fill('Launch')
  await page.getByRole('button', { name: 'Create document' }).click()
  await expect(page.getByRole('heading', { name: 'Launch', exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Icon', exact: true }).click()
  await page.getByRole('searchbox', { name: 'Search icons' }).fill('rocket')
  await page.getByRole('group', { name: 'Icons' }).getByRole('button', { name: 'rocket' }).click()
  await page
    .getByRole('group', { name: 'Icon colour' })
    .getByRole('button', { name: 'Blue' })
    .click()
  await expect(page.getByRole('tab')).toHaveCount(0)
  await accessible(page)
  await page.keyboard.press('Escape')
  await page.reload()
  const shown = page.getByRole('button', { name: 'Icon', exact: true })
  await expect(shown.locator('svg.lucide-rocket')).toBeVisible()
  await expect(shown.locator('span[style*="--hue-blue-tint"]')).toBeVisible()
})

test('AC-B-14-1 a collection exported from the browser is imported into another, with its documents', async ({
  page,
}, testInfo) => {
  const stamp = `${testInfo.project.name} ${Date.now()} ${testInfo.repeatEachIndex}`
  await page.goto('/')
  await page.getByRole('button', { name: 'Bruno Example' }).click()
  // Signed in before the next page load: on WebKit a load begun while the sign-in still redirects is
  // interrupted (task-73).
  await signedIn(page)
  const create = async (name: string) => {
    await page.goto('/')
    await newCollection(page)
    await page.getByLabel('Name').fill(name)
    await page.getByRole('button', { name: 'Create collection' }).click()
    await created(page, name)
  }
  await create(`Source ${stamp}`)
  await page.getByLabel('Title').fill('Handbook')
  await page.getByRole('button', { name: 'Create document' }).click()
  await expect(page.getByRole('heading', { name: 'Handbook', exact: true })).toBeVisible()
  await page
    .getByRole('link', { name: `Source ${stamp}` })
    .first()
    .click()
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Export', exact: true }).click()
  const archive = await (await download).path()

  await create(`Target ${stamp}`)
  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Import an archive' }).click()
  await (await chooser).setFiles(archive)
  await expect(page.getByText('Documents imported: 1.')).toBeVisible()
  await expect(page.getByRole('main').getByRole('link', { name: 'Handbook' })).toBeVisible()
  await accessible(page)
})
