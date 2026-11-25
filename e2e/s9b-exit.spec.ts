// S9b's exit (docs/plans/s9-git-administration.md, S9b step 9), as members walk it in their own browsers: an
// administrator lists the members with their groups and finds no way to change them; renames a shared collection and
// changes its roles, which its members see; sets accent colours, refused with the measured ratio when one fails, used
// by every member once saved; sets a name and a logo that every member and anyone opening a public link sees; opens a
// personal collection only through emergency access, with a reason, reading and never editing it, a link of it
// revoked, its owner told and every document opened audited; gives a personal collection to another member, never to
// themselves, both told, then archives and restores it; none of it reachable by a member who is not an
// administrator. On every browser and size of playwright.config.ts, by keyboard, with an accessibility check, the new
// owner in Italian. Every project shares the server: the appearance is the system's, so each sets the same values.
import { AxeBuilder } from '@axe-core/playwright'
import { expect, type Locator, type Page } from '@playwright/test'
import { created, newCollection } from './home.ts'
import { test as base } from './policy.ts'

const accessible = async (page: Page): Promise<void> => {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(result.violations.map((violation) => violation.id)).toEqual([])
}

// Each member in a browser of their own, as the project sets it up; `undefined`, someone with no account.
const it = base.extend<{ readonly member: (account?: string) => Promise<Page> }>({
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
      if (account === undefined) return page
      await page.goto('/')
      await page.getByRole('button', { name: account }).click()
      // In either language: the new owner in Italian may already have chosen it.
      await expect(page.getByRole('button', { name: /^(Notifications|Notifiche)/ })).toBeVisible()
      return page
    })
  },
})

it.beforeEach(() => {
  it.slow()
})

// A button pressed from the keyboard: focused, then Enter.
const press = async (button: Locator): Promise<void> => {
  await button.focus()
  await button.press('Enter')
}

// A name of this test's own on this project.
const unique = (what: string, project: string): string => `${what} ${project} ${String(Date.now())}`

// A field of an answer's JSON, as a string.
const field = async (
  answer: Awaited<ReturnType<Page['request']['post']>>,
  name: string,
): Promise<string> => {
  expect(answer.ok()).toBe(true)
  const body: unknown = await answer.json()
  return typeof body === 'object' && body !== null
    ? String(new Map(Object.entries(body)).get(name) ?? '')
    : ''
}
const idOf = async (answer: Awaited<ReturnType<Page['request']['post']>>): Promise<string> =>
  field(answer, 'id')

// A personal collection of the member's, made through the API, with one document and its public link.
const personal = async (
  page: Page,
  name: string,
  title: string,
): Promise<{ collection: string; document: string; token: string }> => {
  const collection = await idOf(
    await page.request.post('/api/collections', { data: { name, kind: 'personal' } }),
  )
  const document = await idOf(
    await page.request.post(`/api/collections/${collection}/documents`, { data: { title } }),
  )
  const token = await field(await page.request.post(`/api/documents/${document}/share`), 'token')
  return { collection, document, token }
}

// A page of the administration, from the account menu, by keyboard.
const fromMenu = async (page: Page, link: string): Promise<void> => {
  await page.goto('/')
  await press(page.getByRole('button', { name: /^Account: / }))
  await press(page.getByRole('link', { name: link, exact: true }))
  await expect(page.getByRole('heading', { level: 1, name: link })).toBeVisible()
}

// The member's notification naming this text.
const told = async (page: Page, text: string): Promise<Locator> => {
  await page.goto('/')
  await press(page.getByRole('button', { name: /^(Notifications|Notifiche)/ }))
  return page.getByRole('dialog').getByRole('listitem').filter({ hasText: text })
}

it('AC-G-11-1 AC-G-12-1 the members listed with their groups, never changed; a shared collection renamed and its roles changed, which its members see', async ({
  member,
}, testInfo) => {
  const name = unique('Team', testInfo.project.name)
  const renamed = unique('Squad', testInfo.project.name)
  // Signed in once: a member is known from their first sign-in.
  const dora = await member('Dora Example')
  const grace = await member('Grace Example')

  await it.step(
    'the administrator lists the members and their groups, nothing to change',
    async () => {
      await fromMenu(grace, 'Members and groups')
      await grace.getByRole('searchbox', { name: 'Search members' }).fill('dora')
      const table = grace.getByRole('region', { name: 'Members' }).getByRole('table')
      await expect(table.getByRole('row')).toHaveCount(2)
      await expect(table.getByRole('row').nth(1)).toContainText('Dora Example')
      await expect(table.getByRole('row').nth(1)).toContainText('editors')
      await expect(table.getByRole('row').nth(1)).toContainText('staff')
      await expect(grace.getByRole('main').getByRole('checkbox')).toHaveCount(0)
      await expect(table.getByRole('button')).toHaveCount(0)
      await accessible(grace)
    },
  )

  let address = ''
  await it.step('a new shared collection, read by staff', async () => {
    await newCollection(grace)
    await grace
      .getByRole('dialog', { name: 'New collection' })
      .getByLabel('Name', { exact: true })
      .fill(name)
    await grace.getByRole('radiogroup', { name: 'Kind' }).getByText('Shared').click()
    const people = grace.getByRole('combobox', { name: 'Add people or groups' }).first()
    await people.fill('staff')
    await expect(grace.getByRole('option', { name: 'staff' })).toBeVisible()
    await people.press('ArrowDown')
    await people.press('Enter')
    await grace.getByRole('button', { name: 'Create collection' }).click()
    address = await created(grace, name)
  })

  await dora.goto(address)
  await expect(dora.getByText('Your role: Reader')).toBeVisible()

  await it.step(
    'the administrator renames it from its page and gives editors its writing',
    async () => {
      await fromMenu(grace, 'Collections')
      await press(grace.getByRole('link', { name }))
      await press(grace.getByRole('main').getByRole('button', { name: 'Rename', exact: true }))
      const dialog = grace.getByRole('dialog', { name: `Rename ${name}` })
      await dialog.getByLabel('Title').fill(renamed)
      await press(dialog.getByRole('button', { name: 'Rename', exact: true }))
      await expect(grace.getByRole('heading', { level: 1, name: renamed })).toBeVisible()
      await fromMenu(grace, 'Collections')
      await press(grace.getByRole('button', { name: `Members and roles of ${renamed}` }))
      const roles = grace.getByRole('dialog')
      await roles.getByLabel('Access for people added').selectOption('edit')
      const people = roles.getByRole('combobox', { name: 'Add people or groups' }).first()
      await people.fill('editors')
      await expect(grace.getByRole('option', { name: 'editors' })).toBeVisible()
      await people.press('ArrowDown')
      await people.press('Enter')
      await accessible(grace)
      await press(roles.getByRole('button', { name: 'Save' }))
      await expect(roles).toBeHidden()
    },
  )

  await it.step('its member sees the new name and writes there', async () => {
    await dora.reload()
    await expect(dora.getByRole('heading', { level: 1, name: renamed })).toBeVisible()
    await expect(dora.getByText('Your role: Writer')).toBeVisible()
  })
})

it('AC-G-16-1 AC-G-16-2 AC-G-19-1 accent colours measured, refused and saved; a name and a logo every member and every public link shows', async ({
  member,
}, testInfo) => {
  const grace = await member('Grace Example')
  const light = grace.getByRole('textbox', { name: 'Accent colour, light theme, as hexadecimal' })

  await it.step(
    'a colour below its contrast is refused with the ratio and the surface',
    async () => {
      await fromMenu(grace, 'Appearance')
      await light.fill('#ffd400')
      await expect(grace.getByRole('alert')).toContainText(
        'on the page (light theme): 1.36:1, needs 4.5:1',
      )
      await expect(grace.getByRole('button', { name: 'Save the colours' })).toBeDisabled()
    },
  )

  await it.step('one that passes is saved; a name and a logo too', async () => {
    await light.fill('#1F4FC0')
    await expect(grace.getByRole('alert')).toHaveCount(0)
    await press(grace.getByRole('button', { name: 'Save the colours' }))
    await expect(grace.getByText('Colours saved for everyone.')).toBeVisible()
    await grace.getByRole('textbox', { name: 'Name shown' }).fill('Example Lab')
    await press(grace.getByRole('button', { name: 'Save the name' }))
    await expect(grace.getByText('Name and logo saved for everyone.')).toBeVisible()
    const chooser = grace.waitForEvent('filechooser')
    await grace.getByRole('button', { name: 'Choose an image' }).click()
    await (
      await chooser
    ).setFiles({
      name: 'logo.png',
      mimeType: 'image/png',
      // A one-pixel PNG, synthetic.
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        'base64',
      ),
    })
    await expect(grace.getByRole('img', { name: 'The logo in use' })).toBeVisible()
    await accessible(grace)
  })

  const ada = await member('Ada Example')
  await it.step('every member sees the colour, the name and the logo', async () => {
    await expect(ada.locator('header').getByText('Example Lab')).toBeVisible()
    await expect(ada).toHaveTitle('Example Lab')
    await expect(ada.locator('header img')).toBeVisible()
    expect(
      await ada.evaluate(() =>
        document.documentElement.style.getPropertyValue('--system-accent-light'),
      ),
    ).toBe('#1f4fc0')
    await accessible(ada)
  })

  await it.step('anyone opening a public link sees them', async () => {
    const { token } = await personal(ada, unique('Shared notes', testInfo.project.name), 'Note')
    const stranger = await member()
    await stranger.goto(`/s/${token}`)
    await expect(stranger.getByRole('heading', { level: 1, name: 'Note' })).toBeVisible()
    await expect(stranger.getByText('Example Lab')).toBeVisible()
    await expect(stranger).toHaveTitle('Example Lab')
  })
})

it('AC-A-20-1 AC-A-20-2 AC-A-18-4 a personal collection opened only through emergency access, with a reason, read and never edited, a link revoked, its owner told, every document opened audited', async ({
  member,
}, testInfo) => {
  const name = unique('Diary', testInfo.project.name)
  const dora = await member('Dora Example')
  const made = await personal(dora, name, 'Monday')
  const grace = await member('Grace Example')
  expect((await grace.request.get(`/api/collections/${made.collection}/documents`)).status()).toBe(
    404,
  )

  const row = grace.getByRole('row').filter({ hasText: name })
  await it.step('the administrator starts it with a reason', async () => {
    await fromMenu(grace, 'Personal collections')
    await expect(row).toContainText('Dora Example')
    await press(row.getByRole('button', { name: `Emergency access to ${name}` }))
    const dialog = grace.getByRole('dialog', { name: `Emergency access to ${name}` })
    await expect(dialog.getByRole('button', { name: 'Start emergency access' })).toBeDisabled()
    await dialog.getByRole('textbox', { name: 'Reason, told to Dora Example' }).fill('Dora is away')
    await accessible(grace)
    await press(dialog.getByRole('button', { name: 'Start emergency access' }))
    await expect(
      grace
        .getByRole('region', { name: 'Emergency access', exact: true })
        .getByText(name, { exact: false }),
    ).toBeVisible()
  })

  const opened = grace.getByRole('region', { name: `Emergency access to ${name}` })
  await it.step('the collection and its document read, never edited', async () => {
    await press(opened.getByRole('link', { name: 'Open' }))
    await expect(grace.getByRole('heading', { level: 1, name })).toBeVisible()
    await expect(grace.getByText('Your role: Reader')).toBeVisible()
    await press(grace.getByRole('main').getByRole('link', { name: 'Monday' }))
    await expect(grace.getByRole('heading', { level: 1, name: 'Monday' })).toBeVisible()
    await expect(grace.getByText('Read-only', { exact: true })).toBeVisible({ timeout: 15_000 })
    await accessible(grace)
  })

  await it.step('its link revoked: it no longer opens', async () => {
    await fromMenu(grace, 'Personal collections')
    await press(opened.getByRole('button', { name: 'Revoke the link to Monday' }))
    await expect(opened.getByText('This collection has no live link.')).toBeVisible()
    const stranger = await member()
    await stranger.goto(`/s/${made.token}`)
    await expect(stranger.getByRole('heading', { name: 'This link no longer works' })).toBeVisible()
  })

  await it.step('ended now, the collection is closed again; the reading audited', async () => {
    await press(opened.getByRole('button', { name: 'End now' }))
    await expect(opened).toBeHidden()
    expect(
      (await grace.request.get(`/api/collections/${made.collection}/documents`)).status(),
    ).toBe(404)
    const audit = await grace.request.get('/api/audit?action=emergency.read')
    expect(await audit.text()).toContain(made.document)
  })

  await it.step('the owner is told of the access and of the link', async () => {
    const notices = await told(dora, name)
    await expect(notices.filter({ hasText: 'through emergency access' }).first()).toBeVisible()
    await expect(notices.filter({ hasText: 'revoked a link of' })).toBeVisible()
    await expect(notices.filter({ hasText: 'opened' }).first()).toContainText('Grace Example')
  })
})

it('AC-B-17-1 AC-B-17-2 a personal collection given to another member, never to the administrator, both told; archived and restored', async ({
  member,
}, testInfo) => {
  const name = unique('Recipes', testInfo.project.name)
  const dora = await member('Dora Example')
  const made = await personal(dora, name, 'Soup')
  const nina = await member('Nina Example')
  await nina.getByRole('button', { name: /Nina Example/ }).click()
  await nina.getByLabel(/Language|Lingua/).selectOption('it')
  await expect(nina.getByRole('button', { name: /^Notifiche/ })).toBeVisible()
  await nina.keyboard.press('Escape')
  const grace = await member('Grace Example')
  const row = grace.getByRole('row').filter({ hasText: name })

  // Chosen from the row's menu, by keyboard.
  const act = async (entry: string): Promise<void> => {
    await press(row.getByRole('button', { name: `More for ${name}` }))
    await press(grace.getByRole('menuitem', { name: entry }))
  }

  await it.step('never to the administrator herself', async () => {
    const me = { id: await idOf(await grace.request.get('/api/me')) }
    const refused = await grace.request.post(
      `/api/admin/personal-collections/${made.collection}/owner`,
      { data: { to: me.id, reason: 'Mine now' } },
    )
    expect(refused.status()).toBe(400)
  })

  await it.step('given to Nina with a reason, nothing in it read', async () => {
    await fromMenu(grace, 'Personal collections')
    await act('Give to another member…')
    const dialog = grace.getByRole('dialog', { name: `Give ${name} to another member` })
    // Chosen by keyboard, by the name typed in the list, as S9a's credential is.
    const choice = dialog.getByRole('button', { name: /New owner/ })
    await press(choice)
    await expect(grace.getByRole('option', { name: 'Nina Example' })).toBeVisible()
    await grace.keyboard.type('Nina')
    await grace.keyboard.press('Enter')
    await expect(choice).toContainText('Nina Example')
    await dialog.getByRole('textbox', { name: 'Reason, told to Dora Example' }).fill('Dora left')
    await accessible(grace)
    await press(dialog.getByRole('button', { name: 'Give it' }))
    await expect(row).toContainText('Nina Example')
  })

  await it.step('the new owner has it, the old one no longer; both told', async () => {
    const given = await told(nina, name)
    await expect(given).toContainText('ha ceduto')
    await press(given.getByRole('link', { name }))
    await expect(nina.getByRole('heading', { level: 1, name })).toBeVisible()
    await expect(nina.getByText('Il tuo ruolo: Proprietario')).toBeVisible()
    await expect(await told(dora, name)).toContainText('gave')
    expect((await dora.request.get(`/api/collections/${made.collection}/documents`)).status()).toBe(
      404,
    )
  })

  await it.step(
    'archived with a reason: read-only, on the Archive page, its link stopped',
    async () => {
      await fromMenu(grace, 'Personal collections')
      await act('Archive…')
      const dialog = grace.getByRole('dialog', { name: `Archive ${name}` })
      await dialog.getByRole('textbox', { name: 'Reason, told to Nina Example' }).fill('Closed')
      await press(dialog.getByRole('button', { name: 'Archive it' }))
      await expect(row).toContainText('Archived')
      await nina.goto('/archive')
      await expect(nina.getByRole('heading', { name: 'Collezioni archiviate' })).toBeVisible()
      await press(nina.getByRole('main').getByRole('link', { name }))
      await expect(
        nina.getByText(/Un amministratore ha archiviato questa collezione/),
      ).toBeVisible()
      await expect(nina.getByRole('heading', { name: 'Nuovo documento' })).toHaveCount(0)
      await accessible(nina)
      const stranger = await member()
      await stranger.goto(`/s/${made.token}`)
      await expect(
        stranger.getByRole('heading', { name: 'This link no longer works' }),
      ).toBeVisible()
    },
  )

  await it.step('restored with a reason: changed again, its link back', async () => {
    await act('Restore…')
    const dialog = grace.getByRole('dialog', { name: `Restore ${name}` })
    await dialog.getByRole('textbox', { name: 'Reason, told to Nina Example' }).fill('Reopened')
    await press(dialog.getByRole('button', { name: 'Restore' }))
    await expect(row).not.toContainText('Archived')
    await nina.reload()
    await expect(nina.getByText(/Un amministratore ha archiviato/)).toHaveCount(0)
    await expect(nina.getByRole('heading', { name: 'Nuovo documento' })).toBeVisible()
    const stranger = await member()
    await stranger.goto(`/s/${made.token}`)
    await expect(stranger.getByRole('heading', { level: 1, name: 'Soup' })).toBeVisible()
  })
})

it('NFR-015 none of the administration reachable by a member who is not an administrator', async ({
  member,
}) => {
  const bruno = await member('Bruno Example')
  await press(bruno.getByRole('button', { name: /^Account: / }))
  await expect(bruno.getByRole('link', { name: 'Your public links' })).toBeVisible()
  for (const link of ['Members and groups', 'Collections', 'Personal collections', 'Appearance'])
    await expect(bruno.getByRole('link', { name: link, exact: true })).toHaveCount(0)
  for (const address of [
    '/api/admin/members',
    '/api/admin/collections',
    '/api/admin/personal-collections',
  ])
    expect((await bruno.request.get(address)).status()).toBe(403)
  expect(
    (await bruno.request.put('/api/appearance/name', { data: { name: 'Mine' } })).status(),
  ).toBe(403)
})
