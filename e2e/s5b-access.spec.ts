// S5b step 7 in real browsers (docs/plans/s5-working-together.md): a member opens a document hidden from her and
// one that does not exist, sees the same screen for both, and asks; the request reaches the administrators, with
// her note, and nothing of the missing one (FR-A-14, FR-A-11). On every browser and size, with no content
// security policy violation (the fixture).
import { AxeBuilder } from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'
import { signedIn } from './home.ts'
import { test } from './policy.ts'

const signIn = async (page: Page, account: string): Promise<void> => {
  await page.goto('/')
  await page.getByRole('button', { name: account }).click()
  await signedIn(page)
}

const field = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined

test('AC-A-14-1 AC-A-14-3 a hidden document and a missing one look the same; the request reaches the administrators', async ({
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
  const graceContext = await browser.newContext(options)
  const adaContext = await browser.newContext(options)
  await watch(graceContext)
  await watch(adaContext)
  const grace = await graceContext.newPage()
  const ada = await adaContext.newPage()
  await signIn(grace, 'Grace Example')
  await signIn(ada, 'Ada Example')

  // A shared collection staff read, with no administrator of its own; a document in it only editors read.
  const title = `Hidden ${testInfo.project.name} ${Date.now()}`
  const collection = String(
    field(
      await (
        await grace.request.post('/api/collections', {
          data: {
            name: `Access ${testInfo.project.name} ${Date.now()}`,
            kind: 'shared',
            roles: [
              { right: 'read', subject: { kind: 'group', name: 'staff' } },
              { right: 'read', subject: { kind: 'group', name: 'editors' } },
            ],
          },
        })
      ).json(),
      'id',
    ),
  )
  const hidden = String(
    field(
      await (
        await grace.request.post(`/api/collections/${collection}/documents`, { data: { title } })
      ).json(),
      'id',
    ),
  )
  await grace.request.put(`/api/documents/${hidden}/permissions`, {
    data: { read: [{ kind: 'group', name: 'editors' }], edit: null },
  })

  await ada.goto(`/documents/${hidden}`)
  const heading = ada.getByRole('heading', { name: 'You need access to this document' })
  await expect(heading).toBeVisible()
  const hiddenScreen = await ada.getByRole('main').innerText()
  expect(hiddenScreen).not.toContain(title)
  const results = await new AxeBuilder({ page: ada })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(results.violations.map((violation) => violation.id)).toEqual([])
  await ada.getByRole('textbox', { name: 'Note (optional)' }).fill('For the release review.')
  await ada.getByRole('button', { name: 'Ask for access' }).click()
  await expect(ada.getByRole('status')).toHaveText(
    'Request sent. You will be notified when access is granted.',
  )

  await ada.goto('/documents/no-such-document')
  await expect(heading).toBeVisible()
  expect(await ada.getByRole('main').innerText()).toBe(hiddenScreen)
  await ada.getByRole('button', { name: 'Ask for access' }).click()
  await expect(ada.getByRole('status')).toBeVisible()

  await grace.reload()
  await grace.getByRole('button', { name: /^Notifications/ }).click()
  const panel = grace.getByRole('dialog', { name: 'Notifications' })
  await expect(panel.getByRole('listitem').filter({ hasText: title })).toContainText(
    `Ada Example asks for access to ${title}`,
  )
  await expect(panel.getByRole('listitem').filter({ hasText: title })).toContainText(
    'For the release review.',
  )
})
