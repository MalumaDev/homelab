// S2b's exit, as three people walk it in their own browsers (docs/plans/s2b-sharing-organising.md, step 13):
// an editor who tags, gives an icon, shares and trashes a document by keyboard; a reader who finds it by
// keyboard, may change none of it and exports the collection; and someone with no session who opens the
// link until it is revoked. On every browser and size of playwright.config.ts, with an accessibility check
// on every screen (NFR-020).
import { AxeBuilder } from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'
import { signedIn, newCollection, created } from './home.ts'
import { test as base } from './policy.ts'

const accessible = async (page: Page): Promise<void> => {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(result.violations.map((violation) => violation.id)).toEqual([])
}

// Each person in a browser of their own, as the project sets it up; signed in when an account is named.
const it = base.extend<{ readonly person: (account?: string) => Promise<Page> }>({
  person: async ({ browser, watch }, provide, testInfo) => {
    const { baseURL, viewport, userAgent } = testInfo.project.use
    await provide(async (account) => {
      const context = await browser.newContext({
        ...(baseURL === undefined ? {} : { baseURL }),
        ...(viewport === undefined ? {} : { viewport }),
        ...(userAgent === undefined ? {} : { userAgent }),
      })
      await watch(context)
      const page = await context.newPage()
      if (account === undefined) return page
      await page.goto('/')
      await page.getByRole('button', { name: account }).click()
      await signedIn(page)
      return page
    })
  },
})

// The shared tree; below 900 px it is in the drawer (task-65).
const sharedTree = async (page: Page) => {
  if ((page.viewportSize()?.width ?? 1280) < 900) {
    await page.getByRole('button', { name: 'Open navigation' }).click()
  }
  return page.getByRole('treegrid', { name: 'Shared' })
}

it('an editor, a reader and someone with no session through S2b, by keyboard', async ({
  person,
}, testInfo) => {
  // Four browsers in one test, as in S2a's exit.
  it.slow()
  const name = `Runbooks ${testInfo.project.name} ${Date.now()}`
  let collectionAddress = ''
  const dora = await person('Dora Example')
  const ada = await person('Ada Example')
  let address = ''

  await it.step(
    'the administrator creates a shared collection: staff read, editors write',
    async () => {
      const grace = await person('Grace Example')
      await newCollection(grace)
      await grace.getByLabel('Name').fill(name)
      await grace.getByRole('radiogroup', { name: 'Kind' }).getByText('Shared').click()
      await grace.getByRole('combobox', { name: 'Add people or groups' }).first().fill('staff')
      await grace.getByRole('option', { name: 'staff' }).click()
      await grace.getByLabel('Access for people added').selectOption('edit')
      await grace.getByRole('combobox', { name: 'Add people or groups' }).first().fill('editors')
      await grace.getByRole('option', { name: 'editors' }).click()
      await grace.getByRole('button', { name: 'Create collection' }).click()
      collectionAddress = await created(grace, name)
    },
  )

  await it.step(
    'the editor tags the document, gives it an icon and a public link, by keyboard',
    async () => {
      await dora.goto(collectionAddress)
      await dora.getByLabel('Title').fill('Restart')
      await dora.getByLabel('Title').press('Enter')
      await expect(dora.getByRole('heading', { name: 'Restart', exact: true })).toBeVisible()

      await dora.getByRole('button', { name: 'Add tags' }).focus()
      await dora.keyboard.press('Enter')
      await dora.keyboard.type('ops')
      await dora.keyboard.press('Enter')
      await expect(dora.getByRole('button', { name: 'Colour of the tag ops' })).toBeVisible()

      await dora.getByRole('button', { name: 'Icon', exact: true }).focus()
      await dora.keyboard.press('Enter')
      await dora.getByRole('searchbox', { name: 'Search icons' }).focus()
      await dora.keyboard.type('rocket')
      await expect(
        dora.getByRole('group', { name: 'Icons' }).getByRole('button', { name: 'rocket' }),
      ).toBeVisible()
      await dora.keyboard.press('Tab')
      await dora.keyboard.press('Enter')
      await expect(dora.getByRole('button', { name: 'Remove icon' })).toBeVisible()
      await accessible(dora)
      await dora.keyboard.press('Escape')

      await dora.getByRole('button', { name: 'Share', exact: true }).focus()
      await dora.keyboard.press('Enter')
      await dora.getByRole('menuitem', { name: 'Public link…' }).focus()
      await dora.keyboard.press('Enter')
      await dora.getByRole('button', { name: 'Create public link' }).focus()
      await dora.keyboard.press('Enter')
      address = await dora.getByRole('textbox', { name: 'Public link address' }).inputValue()
      expect(address).toMatch(/\/s\/[\w-]{32}$/)
      await dora.keyboard.press('Escape')
    },
  )

  await it.step(
    'the reader finds it by keyboard, may change none of it, and exports the collection',
    async () => {
      await ada.reload()
      const tree = await sharedTree(ada)
      await tree.getByRole('row', { name }).focus()
      await ada.keyboard.press('ArrowRight')
      await expect(tree.getByRole('row', { name: 'Restart' })).toBeVisible()
      await ada.keyboard.press('ArrowDown')
      await ada.keyboard.press('Enter')
      await expect(ada.getByRole('heading', { name: 'Restart', exact: true })).toBeVisible()
      await expect(ada.getByText('ops', { exact: true })).toBeVisible()
      await expect(ada.getByRole('main').locator('svg.lucide-rocket')).toBeVisible()
      for (const control of ['Icon', 'Add tags', 'Edit tags', 'Share']) {
        await expect(ada.getByRole('button', { name: control, exact: true })).toHaveCount(0)
      }
      await accessible(ada)
      await ada.getByRole('navigation', { name: 'Breadcrumbs' }).getByRole('link', { name }).click()
      await expect(ada.getByRole('button', { name: 'Import an archive' })).toHaveCount(0)
      const download = ada.waitForEvent('download')
      await ada.getByRole('link', { name: 'Export', exact: true }).focus()
      await ada.keyboard.press('Enter')
      expect((await download).suggestedFilename()).toMatch(/^Runbooks .*\.zip$/)
    },
  )

  await it.step(
    'someone with no session reads the link until the editor trashes the document',
    async () => {
      const outside = await person()
      await outside.goto(address)
      await expect(outside.getByRole('heading', { level: 1 })).toHaveText('Restart')
      await expect(outside.getByRole('button')).toHaveCount(0)
      await accessible(outside)

      await dora.getByRole('button', { name: 'More actions' }).focus()
      await dora.keyboard.press('Enter')
      await dora.getByRole('menuitem', { name: 'Move to trash' }).focus()
      await dora.keyboard.press('Enter')
      await expect(dora.getByText(/This document is in the trash/)).toBeVisible()

      await outside.reload()
      await expect(
        outside.getByRole('heading', { name: 'This link no longer works' }),
      ).toBeVisible()
      await accessible(outside)
      await ada.reload()
      const tree = await sharedTree(ada)
      await expect(tree.getByRole('row', { name: 'Restart' })).toHaveCount(0)
    },
  )
})
