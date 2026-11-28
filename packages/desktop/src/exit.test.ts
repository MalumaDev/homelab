import { execFile, spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron, chromium } from 'playwright'
import { beforeAll, describe, expect, test } from 'vitest'

// S12's exit (docs/plans/s12-desktop-app.md, step 9), as a person walks it in the app built from this repository,
// with a team's real server beside it: no server and no sign-in, a collection made by keyboard and a document
// written; a git collection asked for on a computer with no git; nothing a team alone has; a web page in a browser
// that cannot reach the local server; an agent with a personal token at the port set, then refused once the app is
// closed; a connection to the team's server signed into and switched to; the collection moved there, which the team
// sees, and read-only here with a link; the interface in Italian. The installers are checked by installed.test.ts.
const folder = fileURLToPath(new URL('.', import.meta.url)).replace(/[\\/]src[\\/]$/, '')
const serverEntry = fileURLToPath(new URL('../../server/src/main.ts', import.meta.url))
const executable = String((await import('node:module')).createRequire(import.meta.url)('electron'))
beforeAll(async () => {
  const { execSync } = await import('node:child_process')
  execSync('pnpm exec vite build', { cwd: folder, stdio: 'ignore' })
}, 60_000)

const teamUrl = 'http://127.0.0.1:41760'
const json = { 'content-type': 'application/json' }

// The command-line client run as an agent runs it: its token and the system's address in its environment.
const agent = async (client: string, url: string, token: string, ...args: readonly string[]) =>
  new Promise<{ code: number; out: string; err: string }>((resolve) => {
    execFile(
      process.execPath,
      [client, ...args],
      { env: { PATH: process.env['PATH'] ?? '', HOMELAB_URL: url, HOMELAB_TOKEN: token } },
      (error, out, err) => {
        resolve({ code: error === null ? 0 : Number(error.code ?? 1), out, err })
      },
    )
  })

describe('S12’s exit', () => {
  test('AC-G-23-1 AC-G-23-2 AC-G-24-1 AC-G-24-2 AC-G-25-1 AC-G-26-1 AC-G-27-1 alone with no server, an agent at the port set, a team’s server added, the collection moved there; in Italian, by keyboard', async () => {
    // The team's server, with local accounts: its first administrator made with the code it writes to its log.
    const team = spawn(process.execPath, [serverEntry], {
      env: {
        ...process.env,
        HOMELAB_PUBLIC_URL: teamUrl,
        HOMELAB_HOST: '127.0.0.1',
        HOMELAB_PORT: '41760',
        HOMELAB_DATA_DIR: mkdtempSync(join(tmpdir(), 'homelab-team-')),
        HOMELAB_LOCAL_ACCOUNTS: 'true',
        HOMELAB_ADMIN_GROUP: 'administrators',
        HOMELAB_LOG_LEVEL: 'warn',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const setupCode = await new Promise<string>((resolve) => {
      team.stdout.on('data', (chunk: Buffer) => {
        const found = /with the code ([\w-]+)/.exec(chunk.toString())
        if (found?.[1] !== undefined) resolve(found[1])
      })
    })

    // The app, on a computer whose git cannot be found.
    const app = await electron.launch({
      executablePath: executable,
      args: [
        folder,
        `--user-data-dir=${mkdtempSync(join(tmpdir(), 'homelab-exit-'))}`,
        '--lang=en-US',
        // In the Linux container, with no namespaces for Chromium's sandbox.
        ...(process.env['HOMELAB_NO_SANDBOX'] === 'true' ? ['--no-sandbox'] : []),
      ],
      env: {
        ...process.env,
        // On Linux git lies beside everything else in /usr/bin: the Node running the tests is all there is.
        PATH:
          process.platform === 'win32'
            ? (process.env['PATH'] ?? '')
                .split(delimiter)
                .filter((each) => !/git/i.test(each))
                .join(delimiter)
            : dirname(process.execPath),
        HOMELAB_NODE: process.execPath,
        HOMELAB_DESKTOP_PORT: '41795',
      },
    })
    const here = await app.firstWindow()
    await here.getByRole('button', { name: /^Notifications/ }).waitFor({ timeout: 30_000 })
    expect(new URL(here.url()).pathname).not.toBe('/sign-in')

    // A collection made by keyboard, and a document written in it.
    const newCollection = here
      .getByRole('navigation', { name: 'Collections' })
      .getByRole('button', { name: 'New collection' })
    await newCollection.focus()
    await here.keyboard.press('Enter')
    await here
      .getByRole('dialog', { name: 'New collection' })
      .getByLabel('Name')
      .fill('Field notes')
    // No git on this computer: a git collection is not made, and the person is told where to get git.
    await here.getByRole('dialog').getByText('Git repository').click()
    await here.getByRole('alert').filter({ hasText: 'this computer has none' }).waitFor()
    await here.getByRole('dialog').getByText('Database').click()
    await here.getByRole('dialog').getByLabel('Name').press('Enter')
    await here.getByRole('heading', { level: 1, name: 'Field notes' }).waitFor()
    const collection = new URL(here.url()).pathname.split('/').at(-1) ?? ''
    await here.getByLabel('Title', { exact: true }).fill('Checklist')
    await here.getByRole('button', { name: 'Create document' }).click()
    const text = here.getByRole('textbox', { name: 'Document' })
    await text.waitFor()
    await text.click()
    await here.keyboard.type('Pack the tent.')
    await here.getByText('Saved').waitFor({ timeout: 15_000 })

    // Nothing a team alone has: no members or groups, no signing out, no public link.
    await here.getByRole('button', { name: /^Account/ }).click()
    await here.getByRole('link', { name: 'Your agent tokens' }).waitFor()
    expect(await here.getByRole('link', { name: 'Members and groups' }).count()).toBe(0)
    expect(await here.getByRole('button', { name: 'Sign out' }).count()).toBe(0)
    await here.keyboard.press('Escape')
    expect(await here.getByRole('button', { name: 'Public link' }).count()).toBe(0)

    // A web page in a browser on the same computer cannot read the local server.
    const browser = await chromium.launch()
    const page = await browser.newPage()
    await page.goto(teamUrl)
    const read = await page.evaluate(async () =>
      fetch('http://127.0.0.1:41795/api/me', { credentials: 'include' }).then(
        (answer) => `read ${String(answer.status)}`,
        () => 'refused',
      ),
    )
    expect(read).toBe('refused')
    await browser.close()

    // An agent with a personal token writes here, at the port the person set.
    const token = await here.evaluate(async (headers) => {
      const made: unknown = await (
        await fetch('/api/tokens', {
          method: 'POST',
          headers,
          body: JSON.stringify({ name: 'Notes helper', access: 'write' }),
        })
      ).json()
      return String(Reflect.get(Object(made), 'token'))
    }, json)
    const client = join(mkdtempSync(join(tmpdir(), 'homelab-exit-agent-')), 'homelab.mjs')
    writeFileSync(
      client,
      await here.evaluate(async () => (await fetch('/agents/homelab.mjs')).text()),
    )
    const managing = app.waitForEvent('window')
    await app.evaluate(({ Menu }) => {
      Menu.getApplicationMenu()?.getMenuItemById('manage')?.click()
    })
    const manage = await managing
    await manage.getByRole('button', { name: 'Change port' }).click()
    await manage.getByRole('dialog').getByRole('spinbutton', { name: 'Port' }).fill('41796')
    await manage.getByRole('dialog').getByRole('button', { name: 'Change port' }).click()
    await here.waitForURL('http://127.0.0.1:41796/**', { timeout: 30_000 })
    await here.getByRole('button', { name: /^Notifications/ }).waitFor()
    const wrote = await agent(
      client,
      'http://127.0.0.1:41796',
      token,
      'create',
      '--title',
      'From the agent',
      '--collection',
      collection,
    )
    expect(wrote.err).toBe('')
    const gone = await agent(client, 'http://127.0.0.1:41795', token, 'outline', collection)
    expect(gone.err).toContain('cannot be reached')

    // The team's server added, signed into in its own window, and switched to and from.
    await manage.waitForURL('http://127.0.0.1:41796/connections')
    await manage.getByLabel('Name').fill('Team')
    await manage.getByLabel('Address').fill(teamUrl)
    await manage.getByRole('button', { name: 'Add' }).click()
    const opening = app.waitForEvent('window')
    await manage.getByRole('button', { name: 'Open Team' }).click()
    const there = await opening
    await there.waitForURL(`${teamUrl}/**`)
    const setUp = await there.evaluate(
      async ({ code, headers }) =>
        (
          await fetch('/auth/setup', {
            method: 'POST',
            headers,
            body: JSON.stringify({
              code,
              username: 'ada',
              name: 'Ada Example',
              password: 'a long synthetic passphrase',
            }),
          })
        ).status,
      { code: setupCode, headers: json },
    )
    expect(setUp).toBe(204)
    const handbook = await there.evaluate(async (headers) => {
      const made: unknown = await (
        await fetch('/api/collections', {
          method: 'POST',
          headers,
          body: JSON.stringify({ name: 'Team handbook', kind: 'shared' }),
        })
      ).json()
      return String(Reflect.get(Object(made), 'id'))
    }, json)
    await there.goto(teamUrl)
    await there.getByRole('button', { name: /^Notifications/ }).waitFor()
    await app.evaluate(({ Menu }) => {
      Menu.getApplicationMenu()?.getMenuItemById('open-local')?.click()
    })
    await here.getByRole('button', { name: /^Notifications/ }).waitFor()
    expect(
      await here.getByRole('button', { name: /^Account/ }).getAttribute('aria-label'),
    ).not.toContain('Ada Example')

    // The collection moved onto the team's server: there for the team, read-only here with a link.
    await manage.getByLabel('Collection on this computer').selectOption({ label: 'Field notes' })
    await manage.getByLabel('Server').selectOption({ label: 'Team' })
    await manage.getByLabel('Into its collection').selectOption({ label: 'Team handbook' })
    await manage.getByRole('button', { name: 'Move…' }).click()
    await manage.getByRole('dialog').getByRole('button', { name: 'Move' }).click()
    await manage.getByText(/is on the server now, and read-only here/).waitFor({ timeout: 30_000 })
    const arrived = await there.evaluate(async (id) => {
      const listed: unknown = await (await fetch(`/api/collections/${id}/documents`)).json()
      const documents: unknown = Reflect.get(Object(listed), 'documents')
      return (Array.isArray(documents) ? documents : []).map((each: unknown) =>
        String(Reflect.get(Object(each), 'title')),
      )
    }, handbook)
    expect(arrived.toSorted()).toEqual(['Checklist', 'From the agent'])
    await here.goto(`http://127.0.0.1:41796/collections/${collection}`)
    expect(await here.getByRole('link', { name: 'where it went' }).getAttribute('href')).toBe(
      `${teamUrl}/collections/${handbook}`,
    )

    // In Italian, chosen in the account menu.
    await here.getByRole('button', { name: /^Account/ }).click()
    await here.getByLabel(/Language|Lingua/).selectOption('it')
    await here.getByRole('button', { name: /^Notifiche/ }).waitFor()

    // The app closed: the agent is told the server cannot be reached.
    await app.close()
    const closed = await agent(client, 'http://127.0.0.1:41796', token, 'outline', collection)
    expect(closed.err).toContain('cannot be reached')
    team.kill()
  }, 300_000)
})
