// S5b step 9 in real browsers (docs/plans/s5-working-together.md): a personal collection's owner asks to make it
// shared; an administrator follows the notification to the administration's requests, sees what each invitation
// becomes and approves; the owner is its collection administrator (FR-B-21). On every browser and size, with an
// accessibility check and no content security policy violation (the fixture).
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

test('AC-B-21-1 AC-B-21-2 an owner asks, an administrator approves from the requests, and it is shared', async ({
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
  const name = `Notes ${testInfo.project.name} ${Date.now()}`

  await newCollection(ada)
  await ada.getByLabel('Name').fill(name)
  await ada.getByRole('button', { name: 'Create collection' }).click()
  const address = await created(ada, name)
  await ada.getByRole('button', { name: 'Ask to make it shared' }).click()
  await ada.getByRole('alert').getByRole('button', { name: 'Ask', exact: true }).click()
  await expect(
    ada.getByRole('status').filter({ hasText: 'An administrator answers it' }),
  ).toBeVisible()
  await accessible(ada)

  await grace.reload()
  await grace.getByRole('button', { name: /^Notifications/ }).click()
  const told = grace
    .getByRole('dialog', { name: 'Notifications' })
    .getByRole('listitem')
    .filter({ hasText: name })
  await expect(told).toContainText(`Ada Example asks to make ${name} shared`)
  await told.getByRole('link', { name }).click()
  const request = grace.getByRole('article', { name })
  await expect(request).toContainText('Asked by Ada Example')
  await expect(request).toContainText('Collection administrator')
  await accessible(grace)
  await request.getByRole('button', { name: 'Approve' }).click()
  await expect(request).toHaveCount(0)

  await ada.goto(address)
  await expect(ada.getByText('Your role: Collection administrator')).toBeVisible()
  await expect(ada.getByRole('button', { name: 'Ask to make it shared' })).toHaveCount(0)
})
