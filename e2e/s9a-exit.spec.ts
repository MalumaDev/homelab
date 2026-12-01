// S9a's exit (docs/plans/s9-git-administration.md, step 11), as members walk it in their own browsers against the
// test git host over HTTPS (e2e/git-host.ts): an administrator binds a shared git collection and a database
// collection's subtree, each to its folder, with a credential of hers; every version a member records reaches the
// repository as their commit; a change pushed to the repository arrives on a reader's "Check now", at most once a
// minute, and on the host's call with the right secret, never with a wrong one; the owner of a personal collection
// binds it with her own token; no one reads a credential back; a bound collection is found only by who may read it.
// On every browser and size of playwright.config.ts, with an accessibility check, a reader in Italian. Over SSH the
// approved host alone is reached: ssh-docker.test.ts, against a real sshd. Against the container image the test git
// host is out of reach, so the tests are skipped there.
import { createHmac } from 'node:crypto'
import { AxeBuilder } from '@axe-core/playwright'
import { expect, type Locator, type Page } from '@playwright/test'
import { hostFile, hostLog, hostRepository, hostToken, pushOutside } from './git-host.ts'
import { created, newCollection } from './home.ts'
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
      // In either language: the reader in Italian may already have chosen it.
      await expect(page.getByRole('button', { name: /^(Notifications|Notifiche)/ })).toBeVisible()
      return page
    })
  },
})

it.beforeEach(() => {
  it.skip(process.env['E2E_TARGET'] === 'image', 'the test git host is out of the image’s reach')
  it.slow()
})

// A button pressed from the keyboard: focused, then Enter.
const press = async (button: Locator): Promise<void> => {
  await button.focus()
  await button.press('Enter')
}

// A name of this test's own on this project, for the repository, the collection and the credential.
const unique = (what: string, project: string): string => `${what} ${project} ${String(Date.now())}`
const slug = (name: string): string => name.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')

// The member's HTTPS token for the test host, added on their credentials page; never shown again.
const addToken = async (page: Page, name: string): Promise<void> => {
  await page.goto('/credentials')
  await press(page.getByRole('button', { name: 'Add a credential' }))
  await page.getByLabel('Name', { exact: true }).fill(name)
  await page.getByLabel('Token', { exact: true }).fill(hostToken)
  await press(page.getByRole('button', { name: 'Add the credential' }))
  await expect(page.getByRole('button', { name: `Rename ${name}` })).toBeVisible()
  await expect(page.locator('body')).not.toContainText(hostToken)
  await page.goto('/')
}

// The binding's form, filled and sent: the webhook's address and secret, shown this once.
const connect = async (
  page: Page,
  heading: string,
  address: string,
  folder: string,
  credential: string,
  // A document's subtree is connected from its actions' menu; a collection from its page.
  fromMenu = false,
): Promise<{ hookAddress: string; secret: string }> => {
  if (fromMenu) {
    await press(page.getByRole('button', { name: 'More actions' }))
    await press(page.getByRole('menuitem', { name: 'Connect to git…' }))
  } else await press(page.getByRole('button', { name: 'Connect to git…' }))
  const dialog = page.getByRole('dialog', { name: heading })
  await dialog.getByLabel('Repository address').fill(address)
  await dialog.getByLabel('Folder').fill(folder)
  // Chosen by keyboard, by its name typed in the list: at 360 px the list opens over its button, and a click there
  // chose whichever credential was under it.
  const choice = dialog.getByRole('button', { name: /Credential/ })
  await press(choice)
  await expect(page.getByRole('option', { name: `HTTPS token “${credential}”` })).toBeVisible()
  await page.keyboard.type(credential)
  await page.keyboard.press('Enter')
  await expect(choice).toContainText(credential)
  await press(dialog.getByRole('button', { name: 'Connect' }))
  // Bound, the dialog is the binding's: its heading says so.
  const done = page.getByRole('dialog')
  await expect(
    done.getByText('Connected: the documents and the repository are in step.'),
  ).toBeVisible({
    timeout: 20_000,
  })
  await accessible(page)
  const shown = done.locator('dd code')
  const hookAddress = (await shown.nth(0).textContent()) ?? ''
  const secret = (await shown.nth(1).textContent()) ?? ''
  await press(done.getByRole('button', { name: 'Done' }))
  await expect(done).toBeHidden()
  return { hookAddress, secret }
}

// A document made in the open collection, its page open.
const newDocument = async (page: Page, title: string): Promise<string> => {
  await page.getByLabel('Title').fill(title)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  await expect(page.getByText('Saved')).toBeVisible({ timeout: 15_000 })
  return new URL(page.url()).pathname
}

// The host's call, signed as GitHub signs it, with this secret.
const call = async (page: Page, hookAddress: string, secret: string): Promise<number> => {
  const body = JSON.stringify({ ref: 'refs/heads/main' })
  const response = await page.request.post(hookAddress, {
    data: body,
    headers: {
      'content-type': 'application/json',
      'x-hub-signature-256': `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`,
    },
  })
  return response.status()
}

it('AC-G-02-1 AC-G-03-1 AC-G-03-3 AC-G-04-1 AC-G-17-1 a shared git collection bound, its versions pushed as their writers, a change brought in on a reader’s check', async ({
  member,
}, testInfo) => {
  const name = unique('Synced', testInfo.project.name)
  const repository = slug(name)
  const address = hostRepository(repository)
  const credential = unique('Host token', testInfo.project.name)
  const grace = await member('Grace Example')
  let collectionAddress = ''
  let hook = { hookAddress: '', secret: '' }

  await it.step(
    'the administrator adds her token and binds a new shared git collection',
    async () => {
      await addToken(grace, credential)
      await newCollection(grace)
      await grace.getByLabel('Name').fill(name)
      await grace.getByRole('radiogroup', { name: 'Kind' }).getByText('Shared').click()
      await grace.getByRole('radiogroup', { name: 'Storage' }).getByText('Git repository').click()
      const people = grace.getByRole('combobox', { name: 'Add people or groups' }).first()
      for (const [access, group] of [
        ['read', 'staff'],
        ['edit', 'editors'],
      ] as const) {
        await grace.getByLabel('Access for people added').selectOption(access)
        await people.fill(group)
        await expect(grace.getByRole('option', { name: group })).toBeVisible()
        await people.press('ArrowDown')
        await people.press('Enter')
        await expect(grace.getByRole('listbox')).toBeHidden()
      }
      await grace.getByRole('button', { name: 'Create collection' }).click()
      collectionAddress = await created(grace, name)
      hook = await connect(grace, `Connect “${name}” to git`, address, 'docs', credential)
      await expect(grace.getByRole('button', { name: 'Git: details' })).toBeVisible()
    },
  )

  const dora = await member('Dora Example')
  let plan = ''
  await it.step('two members’ versions reach the repository, each as their commit', async () => {
    await dora.goto(collectionAddress)
    plan = await newDocument(dora, 'Plan')
    await dora.getByRole('textbox', { name: 'Document' }).focus()
    await dora.keyboard.type('the first words')
    await expect(dora.getByText('Saved')).toBeVisible()
    await dora.goto('/')
    await expect
      .poll(() => hostFile(repository, 'docs/Plan.md'), { timeout: 20_000 })
      .toContain('the first words')
    await grace.goto(plan)
    await expect(grace.getByText('Saved')).toBeVisible({ timeout: 15_000 })
    const text = grace.getByRole('textbox', { name: 'Document' })
    await text.focus()
    await grace.keyboard.press('ControlOrMeta+End')
    await grace.keyboard.type(' and more')
    await expect(grace.getByText('Saved')).toBeVisible()
    await grace.goto('/')
    await expect
      .poll(() => hostFile(repository, 'docs/Plan.md'), { timeout: 20_000 })
      .toContain('and more')
    const log = hostLog(repository)
    expect(log).toMatch(/^Dora Example\|/m)
    expect(log).toMatch(/^Grace Example\|/m)
  })

  const nina = await member('Nina Example')
  await it.step(
    'a change pushed to the repository arrives on a reader’s check, in Italian, once a minute',
    async () => {
      await nina.getByRole('button', { name: /Nina Example/ }).click()
      await nina.getByLabel(/Language|Lingua/).selectOption('it')
      await expect(nina.getByRole('button', { name: /^Notifiche/ })).toBeVisible()
      await nina.keyboard.press('Escape')
      pushOutside(repository, 'docs/Plan.md', (text) =>
        text.replace('the first words', 'the words from outside'),
      )
      await nina.goto(collectionAddress)
      await press(nina.getByRole('button', { name: 'Git: dettagli' }))
      await expect(nina.getByText(address)).toBeVisible()
      const check = nina.getByRole('button', { name: 'Controlla aggiornamenti ora' })
      await press(check)
      await expect(nina.getByText('Controllato ora', { exact: false })).toBeVisible({
        timeout: 20_000,
      })
      await press(check)
      await expect(nina.getByText(/Controllato meno di un minuto fa/)).toBeVisible()
      await accessible(nina)
      await nina.goto(plan)
      await expect(nina.getByRole('textbox', { name: /Document/ })).toContainText(
        'the words from outside',
        { timeout: 15_000 },
      )
    },
  )

  await it.step('the host’s call is taken with the right secret alone', async () => {
    expect(await call(grace, hook.hookAddress, 'not-the-secret')).toBe(401)
    expect(await call(grace, hook.hookAddress, hook.secret)).toBe(202)
  })

  await it.step(
    'no one reads the credential back; the binding is found only by its readers',
    async () => {
      const id = collectionAddress.split('/').at(-1) ?? ''
      const answers = await Promise.all([
        grace.request.get('/api/credentials'),
        grace.request.get(`/api/collections/${id}/binding`),
        grace.request.get('/api/bindings'),
      ])
      for (const answer of answers) {
        expect(answer.status()).toBe(200)
        expect(await answer.text()).not.toContain(hostToken)
      }
      await grace.goto('/admin/git')
      await expect(grace.getByRole('link', { name })).toBeVisible()
      await accessible(grace)
      const bruno = await member('Bruno Example')
      expect((await bruno.request.get(`/api/collections/${id}/binding`)).status()).toBe(404)
    },
  )
})

it('AC-G-01-1 AC-G-03-1 a database collection’s subtree bound to its folder, a change brought in on the host’s call', async ({
  member,
}, testInfo) => {
  const name = unique('Handbook', testInfo.project.name)
  const repository = slug(name)
  const credential = unique('Host token', testInfo.project.name)
  const grace = await member('Grace Example')
  let hook = { hookAddress: '', secret: '' }
  let manual = ''
  let guide = ''

  await it.step('the administrator binds one document’s subtree from its page', async () => {
    await addToken(grace, credential)
    await newCollection(grace)
    await grace.getByLabel('Name').fill(name)
    await grace.getByRole('radiogroup', { name: 'Kind' }).getByText('Shared').click()
    await grace.getByRole('button', { name: 'Create collection' }).click()
    await created(grace, name)
    manual = (await newDocument(grace, 'Manual')).split('/').at(-1) ?? ''
    hook = await connect(
      grace,
      'Connect “Manual” to git',
      hostRepository(repository),
      'manual',
      credential,
      true,
    )
    await expect(grace.getByRole('button', { name: 'Git: details' })).toBeVisible()
  })

  await it.step('a document under it becomes a file of the folder', async () => {
    const made = await grace.request.post(`/api/documents/${manual}/documents`, {
      data: { title: 'Guide' },
    })
    expect(made.status()).toBe(201)
    const answer: unknown = await made.json()
    guide = typeof answer === 'object' && answer !== null && 'id' in answer ? String(answer.id) : ''
    await expect
      .poll(() => hostFile(repository, 'manual/Guide.md'), { timeout: 20_000 })
      .toMatch(/title: Guide/)
    expect(hostFile(repository, 'Manual.md')).toBeUndefined()
  })

  await it.step('a change pushed arrives on the host’s call, never on a wrong secret', async () => {
    pushOutside(repository, 'manual/Guide.md', (text) => `${text}\n\nWritten at the host.\n`)
    expect(await call(grace, hook.hookAddress, 'not-the-secret')).toBe(401)
    expect(await call(grace, hook.hookAddress, hook.secret)).toBe(202)
    await grace.goto(`/documents/${guide}`)
    await expect(grace.getByRole('textbox', { name: 'Document' })).toContainText(
      'Written at the host.',
      { timeout: 20_000 },
    )
    await accessible(grace)
  })
})

it('AC-G-01-2 the owner of a personal collection binds a subtree in it with her own token', async ({
  member,
}, testInfo) => {
  const name = unique('Notes', testInfo.project.name)
  const repository = slug(name)
  const credential = unique('My token', testInfo.project.name)
  const dora = await member('Dora Example')
  await addToken(dora, credential)
  await newCollection(dora)
  await dora.getByLabel('Name').fill(name)
  await dora.getByRole('button', { name: 'Create collection' }).click()
  await created(dora, name)
  const diary = (await newDocument(dora, 'Diary')).split('/').at(-1) ?? ''
  await connect(
    dora,
    'Connect “Diary” to git',
    hostRepository(repository),
    'diary',
    credential,
    true,
  )
  const made = await dora.request.post(`/api/documents/${diary}/documents`, {
    data: { title: 'Monday' },
  })
  expect(made.status()).toBe(201)
  await expect
    .poll(() => hostFile(repository, 'diary/Monday.md'), { timeout: 20_000 })
    .toMatch(/title: Monday/)
  expect(hostLog(repository)).toMatch(/^Dora Example\|/m)
})
