// S5b's exit (docs/plans/s5-working-together.md, step 10), joining what steps 5, 7 and 9 test alone: a member's home
// greets her and gathers what she created and viewed; access asked for a hidden document is given and she is told,
// its link opening it. On every browser and size, with an accessibility check and no content security policy
// violation. Pins (s5b-pins), the access screen alike for a missing document (s5b-access) and a collection made
// shared (s5b-sharing) have their own; the approval turned off is the server's and a story's, as switching it here
// would change it for every other run on the same server.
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

const field = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined

test('AC-E-13-1 AC-E-14-1 AC-A-14-5 a home that gathers a member’s documents, and access asked, given and told', async ({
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
  for (const account of ['Ada Example', 'Grace Example']) {
    const context = await browser.newContext(options)
    await watch(context)
    const page = await context.newPage()
    await page.goto('/')
    await page.getByRole('button', { name: account }).click()
    await signedIn(page)
    pages.push(page)
  }
  const [ada, grace] = pages
  if (ada === undefined || grace === undefined) throw new Error('two members')
  const stamp = `${testInfo.project.name} ${Date.now()}`

  await test.step('the home greets the member and gathers what she created and viewed', async () => {
    await expect(ada.getByRole('heading', { level: 1 })).toContainText('Ada')
    const name = `Desk ${stamp}`
    await newCollection(ada)
    await ada.getByLabel('Name').fill(name)
    await ada.getByRole('button', { name: 'Create collection' }).click()
    await created(ada, name)
    await ada.getByLabel('Title').fill(`Draft ${stamp}`)
    await ada.getByRole('button', { name: 'Create document' }).click()
    await expect(ada.getByRole('heading', { level: 1, name: `Draft ${stamp}` })).toBeVisible()
    await ada.goto('/')
    await expect(
      ada
        .getByRole('region', { name: 'Created by you' })
        .getByRole('link', { name: `Draft ${stamp}` }),
    ).toBeVisible()
    await expect(
      ada
        .getByRole('region', { name: 'Recently viewed' })
        .getByRole('link', { name: `Draft ${stamp}` }),
    ).toBeVisible()
    await accessible(ada)
  })

  await test.step('access asked for a hidden document is given, and the member is told and opens it', async () => {
    const title = `Locked ${stamp}`
    const collection = String(
      field(
        await (
          await grace.request.post('/api/collections', {
            data: {
              name: `Locked ${stamp}`,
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
    await ada.getByRole('button', { name: 'Ask for access' }).click()
    await expect(ada.getByRole('status')).toBeVisible()
    // The administrator gives it, as the access dialog does: the document's narrowing taken away.
    await grace.request.put(`/api/documents/${hidden}/permissions`, {
      data: { read: null, edit: null },
    })
    await ada.goto('/')
    await ada.getByRole('button', { name: /^Notifications/ }).click()
    const told = ada
      .getByRole('dialog', { name: 'Notifications' })
      .getByRole('listitem')
      .filter({ hasText: title })
    await expect(told).toContainText(`You can now read ${title}`)
    await told.getByRole('link', { name: title }).click()
    await expect(ada.getByRole('heading', { level: 1, name: title })).toBeVisible()
  })
})
