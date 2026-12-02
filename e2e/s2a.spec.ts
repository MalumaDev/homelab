// S2a's exit, as four members walk it in their own browsers (docs/plans/s2a-permissions-tree.md): an
// administrator, a collection administrator, a writer and a reader; on every browser and size of
// playwright.config.ts, with an accessibility check on every screen (NFR-020).
import { AxeBuilder } from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'
import { signedIn, newCollection, created } from './home.ts'
import { test as base } from './policy.ts'

const accessible = async (page: Page): Promise<void> => {
  const result = await it.step('axe', async () =>
    new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze(),
  )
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

// The shared tree; below 900 px it is in the drawer, opened from the top bar's menu button (task-65).
const sharedTree = async (page: Page) => {
  if ((page.viewportSize()?.width ?? 1280) < 900) {
    await page.getByRole('button', { name: 'Open navigation' }).click()
    await accessible(page)
  }
  return page.getByRole('treegrid', { name: 'Shared' })
}

const add = async (page: Page, name: string, option: string): Promise<void> => {
  await page.getByRole('combobox', { name: 'Add people or groups' }).first().fill(name)
  await page.getByRole('option', { name: option }).click()
}

it('a shared collection through its four roles, and a document a reader may not read', async ({
  member,
}, testInfo) => {
  // Four browsers in one test: WebKit at desktop size renders at twice the density and took 52 s on
  // Windows where 8 s sufficed at density 1 (S2a step 11), so this test gets three times the time.
  it.slow()
  const name = `Handbook ${testInfo.project.name} ${Date.now()}`
  let collectionAddress = ''

  // Members are known to the directory once they have signed in.
  const dora = await member('Dora Example')
  const ada = await member('Ada Example')
  const bruno = await member('Bruno Example')

  // Where the writer's narrowed document lives, for the reader to try.
  let secret = ''

  // The administrator creates it with its roles: staff read, editors write, Bruno administers it.
  await it.step('the administrator creates it with its roles', async () => {
    const grace = await member('Grace Example')
    await newCollection(grace)
    await grace.getByLabel('Name').fill(name)
    await grace.getByRole('radiogroup', { name: 'Kind' }).getByText('Shared').click()
    await add(grace, 'staff', 'staff')
    await grace.getByLabel('Access for people added').selectOption('edit')
    await add(grace, 'editors', 'editors')
    await grace.getByLabel('Access for people added').selectOption('admin')
    await add(grace, 'Bruno', 'Bruno Example')
    await accessible(grace)
    await grace.getByRole('button', { name: 'Create collection' }).click()
    collectionAddress = await created(grace, name)
  })

  // The writer builds a document and one under it that only editors read.
  await it.step('the writer builds and narrows', async () => {
    await dora.goto(collectionAddress)
    await expect(dora.getByText('Your role: Writer')).toBeVisible()
    await dora.getByLabel('Title').fill('Guide')
    await dora.getByRole('button', { name: 'Create document' }).click()
    await expect(dora.getByRole('heading', { name: 'Guide' })).toBeVisible()
    const shared = await sharedTree(dora)
    await shared.getByRole('row', { name }).focus()
    await dora.keyboard.press('ArrowRight')
    await shared.getByRole('row', { name: 'Guide' }).focus()
    await dora.keyboard.press('Shift+F10')
    await dora.getByRole('menuitem', { name: 'New document inside' }).click()
    await dora.getByRole('dialog').getByLabel('Title').fill('Secret plan')
    await dora.getByRole('dialog').getByRole('button', { name: 'Create document' }).click()
    await expect(dora.getByRole('heading', { name: 'Secret plan' })).toBeVisible()
    secret = dora.url()
    await dora.getByRole('button', { name: 'Share', exact: true }).click()
    await dora.getByRole('menuitem', { name: 'Permissions…' }).click()
    await dora.getByRole('dialog').getByText('Only these people and groups').first().click()
    await add(dora, 'editors', 'editors')
    await accessible(dora)
    await dora.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
    await expect(dora.getByRole('dialog')).toBeHidden()
  })

  // The reader walks the tree by keyboard, sees no editing control, and never meets the secret.
  await it.step('the reader walks the tree', async () => {
    await ada.reload()
    const tree = await sharedTree(ada)
    await tree.getByRole('row', { name }).focus()
    await ada.keyboard.press('ArrowRight')
    await expect(tree.getByRole('row', { name: 'Guide' })).toBeVisible()
    await ada.keyboard.press('ArrowDown')
    await ada.keyboard.press('Enter')
    await expect(ada.getByRole('heading', { name: 'Guide' })).toBeVisible()
    await expect(ada.getByRole('button', { name: 'Share', exact: true })).toHaveCount(0)
    await expect(ada.getByText('Secret plan')).toHaveCount(0)
    await accessible(ada)
    await ada.getByRole('navigation', { name: 'Breadcrumbs' }).getByRole('link', { name }).click()
    await expect(ada.getByText('Your role: Reader')).toBeVisible()
    await expect(ada.getByRole('button', { name: 'Create document' })).toHaveCount(0)
    await ada.goto(secret)
    // Since S5b, the access screen: the same for a hidden document and a missing one (FR-A-14).
    await expect(
      ada.getByRole('heading', { name: 'You need access to this document' }),
    ).toBeVisible()
    await expect(ada.getByRole('heading', { name: 'Secret plan' })).toHaveCount(0)
  })

  // The collection administrator may change the roles.
  await it.step('the collection administrator may change the roles', async () => {
    await bruno.goto(collectionAddress)
    await expect(bruno.getByText('Your role: Collection administrator')).toBeVisible()
    await bruno.getByRole('button', { name: 'People' }).click()
    await expect(bruno.getByRole('dialog').getByRole('button', { name: 'Save' })).toBeVisible()
    await accessible(bruno)
  })
})

it('a personal collection: its owner invites a member, who accepts and later leaves', async ({
  member,
}, testInfo) => {
  const name = `Recipes ${testInfo.project.name} ${Date.now()}`
  let collectionAddress = ''
  const dora = await member('Dora Example')
  const ada = await member('Ada Example')
  await newCollection(ada)
  await ada.getByLabel('Name').fill(name)
  await ada.getByRole('button', { name: 'Create collection' }).click()
  collectionAddress = await created(ada, name)
  await ada.getByRole('button', { name: 'Invite' }).click()
  await add(ada, 'Dora', 'Dora Example')
  await expect(ada.getByRole('dialog').getByText('Waiting for an answer')).toBeVisible()
  await accessible(ada)

  await dora.goto('/')
  const invitation = dora.getByRole('listitem').filter({ hasText: `invites you to read ${name}` })
  await invitation.getByRole('button', { name: 'Accept' }).click()
  await dora.goto(collectionAddress)
  await expect(dora.getByText('Your role: Reader')).toBeVisible()
  await dora.getByRole('button', { name: 'Leave this collection' }).click()
  await dora.getByRole('dialog').getByRole('button', { name: 'Leave', exact: true }).click()
  await signedIn(dora)
  await expect(dora.getByRole('row', { name })).toHaveCount(0)
})
