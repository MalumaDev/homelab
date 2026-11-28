import { execSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs'
import { createServer, request } from 'node:http'
import { createRequire } from 'node:module'
import { networkInterfaces, tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'
import { beforeAll, describe, expect, test } from 'vitest'

// Every file in a folder, its own and its subfolders'.
const filesIn = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))

// The desktop app's shell (S12 step 3, decision-31): Electron started as a person starts it, the unchanged server
// run beside it by the Node the tests run on, on a port of its own and a fresh data folder.
// The package's folder, without its last separator: on Windows a trailing `\` escapes the quote that ends the
// argument, and Electron is given no app.
const folder = fileURLToPath(new URL('.', import.meta.url)).replace(/[\\/]src[\\/]$/, '')
const executable = String(createRequire(import.meta.url)('electron'))
beforeAll(() => {
  execSync('pnpm exec vite build', { cwd: folder, stdio: 'ignore' })
}, 60_000)

const port = 41790
const address = `http://127.0.0.1:${String(port)}`

// The status of a request for `/health/live` naming `host`, or the error's code when nothing answers.
const asked = async (host: string, at = '127.0.0.1') =>
  new Promise<number | string>((resolve) => {
    const sent = request({ host: at, port, path: '/health/live', headers: { host } }, (answer) => {
      answer.resume()
      resolve(answer.statusCode ?? 0)
    })
    sent.setTimeout(3000, () => {
      sent.destroy()
      resolve('timeout')
    })
    sent.on('error', (error: Readonly<NodeJS.ErrnoException>) => {
      resolve(error.code ?? 'error')
    })
    sent.end()
  })

describe('the desktop app', () => {
  test('AC-G-24-1 AC-G-23-1 it starts the server on the loopback address and opens it, the person in with no sign-in; another host is refused; nothing answers elsewhere; it stops with the app, its secret in no file', async () => {
    const profile = mkdtempSync(join(tmpdir(), 'homelab-desktop-'))
    const app = await electron.launch({
      executablePath: executable,
      args: [folder, `--user-data-dir=${profile}`],
      env: {
        ...process.env,
        HOMELAB_NODE: process.execPath,
        HOMELAB_DESKTOP_PORT: String(port),
      },
    })
    expect(await app.evaluate(({ app: main }) => main.getPath('userData'))).toBe(profile)
    const window = await app.firstWindow()
    await window.waitForURL(`${address}/**`, { timeout: 30_000 })
    await expect.poll(async () => window.title()).toMatch(/homelab/)
    await window.getByRole('button', { name: /^Notifications/ }).waitFor({ timeout: 30_000 })
    expect(new URL(window.url()).pathname).not.toBe('/sign-in')
    const secret = await app.evaluate(async ({ session }) => {
      const [cookie] = await session
        .fromPartition('persist:local')
        .cookies.get({ name: 'homelab_desktop' })
      return cookie?.value ?? ''
    })
    expect(secret.length).toBeGreaterThan(32)

    expect(await asked(`127.0.0.1:${String(port)}`)).toBe(200)
    expect(await asked(`evil.example.test:${String(port)}`)).toBe(403)
    const outside = Object.values(networkInterfaces())
      .flat()
      .find((each) => each?.family === 'IPv4' && !each.internal)
    if (outside !== undefined)
      expect(await asked(`${outside.address}:${String(port)}`, outside.address)).toBe(
        'ECONNREFUSED',
      )

    await app.close()
    await expect.poll(async () => asked(`127.0.0.1:${String(port)}`)).toBe('ECONNREFUSED')
    const keeping = filesIn(profile).filter((file) =>
      readFileSync(file).includes(Buffer.from(secret)),
    )
    expect(keeping).toEqual([])
  }, 90_000)

  test('AC-G-26-1 a server added, opened in a window of its own with its own stored data, switched to from the menu, renamed, and removed with all the app kept for it; its pages get no bridge', async () => {
    // A stand-in for a team's server: it signs the window in with a cookie of its own.
    const remote = createServer((_asked, answer) => {
      answer.writeHead(200, {
        'content-type': 'text/html',
        'set-cookie': 'remote_session=signed-in; Path=/; HttpOnly',
      })
      answer.end('<!doctype html><title>Team server</title><p>Team server</p>')
    })
    await new Promise<void>((resolve) => {
      remote.listen(41792, '127.0.0.1', resolve)
    })
    const remoteUrl = 'http://127.0.0.1:41792'
    const profile = mkdtempSync(join(tmpdir(), 'homelab-desktop-'))
    const app = await electron.launch({
      executablePath: executable,
      // In English whatever the computer speaks: its pages follow the computer's language.
      args: [folder, `--user-data-dir=${profile}`, '--lang=en-US'],
      env: { ...process.env, HOMELAB_NODE: process.execPath, HOMELAB_DESKTOP_PORT: '41791' },
    })
    const local = await app.firstWindow()
    await local.getByRole('button', { name: /^Notifications/ }).waitFor({ timeout: 30_000 })
    const cookies = async (partition: string) =>
      app.evaluate(
        async ({ session }, name) =>
          (await session.fromPartition(name).cookies.get({})).map((cookie) => cookie.name),
        partition,
      )
    const click = async (id: string) =>
      app.evaluate(({ Menu }, item) => {
        Menu.getApplicationMenu()?.getMenuItemById(item)?.click()
      }, id)

    const managing = app.waitForEvent('window')
    await click('manage')
    const manage = await managing
    await manage.getByRole('heading', { name: 'Connections' }).waitFor()
    await manage.getByLabel('Name').fill('Team')
    await manage.getByLabel('Address').fill(remoteUrl)
    await manage.getByRole('button', { name: 'Add' }).click()
    await manage.getByRole('button', { name: 'Open Team' }).waitFor()
    const stored: unknown = JSON.parse(readFileSync(join(profile, 'connections.json'), 'utf8'))
    expect(stored).toMatchObject([{ name: 'Team', url: remoteUrl }])
    const id = String(Reflect.get(Array.isArray(stored) ? Object(stored[0]) : {}, 'id'))

    const opening = app.waitForEvent('window')
    await manage.getByRole('button', { name: 'Open Team' }).click()
    const team = await opening
    await team.getByText('Team server').waitFor()
    expect(await team.evaluate(() => 'homelabDesktop' in window)).toBe(false)
    expect(await local.evaluate(() => 'homelabDesktop' in window)).toBe(false)
    expect(await cookies(`persist:${id}`)).toEqual(['remote_session'])
    expect(await cookies('persist:local')).not.toContain('remote_session')

    // Switched from the menu: the window already open comes forward, not another.
    await click('open-local')
    await click(`open-${id}`)
    expect(app.windows()).toHaveLength(3)

    await manage.getByRole('button', { name: 'Rename Team' }).click()
    const name = manage.getByRole('dialog').getByRole('textbox', { name: 'Name' })
    await name.fill('Team handbook')
    await manage.getByRole('dialog').getByRole('button', { name: 'Rename' }).click()
    await manage.getByRole('button', { name: 'Remove Team handbook' }).click()
    await manage.getByRole('dialog').getByRole('button', { name: 'Remove' }).click()
    await manage.getByRole('button', { name: 'Open Team handbook' }).waitFor({ state: 'detached' })
    expect(JSON.parse(readFileSync(join(profile, 'connections.json'), 'utf8'))).toEqual([])
    expect(await cookies(`persist:${id}`)).toEqual([])
    expect(app.windows()).toHaveLength(2)
    await app.close()
    // Its folder, held by the session until the app ends, is gone by the next start at the latest.
    const again = await electron.launch({
      executablePath: executable,
      args: [folder, `--user-data-dir=${profile}`, '--lang=en-US'],
      env: { ...process.env, HOMELAB_NODE: process.execPath, HOMELAB_DESKTOP_PORT: '41791' },
    })
    await (await again.firstWindow()).waitForURL(`http://127.0.0.1:41791/**`, { timeout: 30_000 })
    await again.close()
    expect(existsSync(join(profile, 'Partitions', id))).toBe(false)
    remote.close()
  }, 120_000)

  test('AC-G-27-1 a collection of this computer moved onto a server: asked to sign in there first, then exported here, imported there into a collection chosen, and read-only here with a link', async () => {
    // A stand-in for a team's server: its collections once signed in, and the archive it was sent.
    const sent: Buffer[] = []
    const remote = createServer((incoming, answer) => {
      const signedIn = (incoming.headers.cookie ?? '').includes('remote_session=signed-in')
      if (incoming.url === '/') {
        answer.writeHead(200, {
          'content-type': 'text/html',
          'set-cookie': 'remote_session=signed-in; Path=/; HttpOnly',
        })
        answer.end('<!doctype html><title>Team server</title><p>Team server</p>')
        return
      }
      if (!signedIn) {
        answer.writeHead(401, { 'content-type': 'application/json' }).end('{}')
        return
      }
      if (incoming.url === '/api/collections') {
        answer.writeHead(200, { 'content-type': 'application/json' })
        answer.end(
          JSON.stringify({
            collections: [
              { id: 'r-handbook', name: 'Handbook', role: 'writer', archived: false },
              { id: 'r-read', name: 'Read only', role: 'reader', archived: false },
            ],
          }),
        )
        return
      }
      if (incoming.url === '/api/collections/r-handbook/import' && incoming.method === 'POST') {
        const parts: Buffer[] = []
        incoming.on('data', (part: Buffer) => {
          parts.push(part)
        })
        incoming.on('end', () => {
          sent.push(Buffer.concat(parts))
          answer.writeHead(200, { 'content-type': 'application/json' })
          answer.end('{"imported":1,"skipped":[]}')
        })
        return
      }
      answer.writeHead(404).end()
    })
    await new Promise<void>((resolve) => {
      remote.listen(41793, '127.0.0.1', resolve)
    })
    const remoteUrl = 'http://127.0.0.1:41793'
    const profile = mkdtempSync(join(tmpdir(), 'homelab-desktop-'))
    const app = await electron.launch({
      executablePath: executable,
      args: [folder, `--user-data-dir=${profile}`, '--lang=en-US'],
      env: { ...process.env, HOMELAB_NODE: process.execPath, HOMELAB_DESKTOP_PORT: '41794' },
    })
    const local = await app.firstWindow()
    await local.getByRole('button', { name: /^Notifications/ }).waitFor({ timeout: 30_000 })
    // A collection with a document, made on this computer.
    const collection = await local.evaluate(async () => {
      const json = { 'content-type': 'application/json' }
      const made: unknown = await (
        await fetch('/api/collections', {
          method: 'POST',
          headers: json,
          body: JSON.stringify({ name: 'Notes', kind: 'shared' }),
        })
      ).json()
      const id = String(Reflect.get(Object(made), 'id'))
      await fetch(`/api/collections/${id}/documents`, {
        method: 'POST',
        headers: json,
        body: JSON.stringify({ title: 'First steps' }),
      })
      return id
    })

    const managing = app.waitForEvent('window')
    await app.evaluate(({ Menu }) => {
      Menu.getApplicationMenu()?.getMenuItemById('manage')?.click()
    })
    const manage = await managing
    await manage.getByLabel('Name').fill('Team')
    await manage.getByLabel('Address').fill(remoteUrl)
    await manage.getByRole('button', { name: 'Add' }).click()
    await manage.getByLabel('Collection on this computer').selectOption({ label: 'Notes' })
    await manage.getByLabel('Server').selectOption({ label: 'Team' })
    await manage.getByRole('alert').filter({ hasText: 'Sign in to Team first' }).waitFor()
    const moving = manage
      .locator('section')
      .filter({ has: manage.getByRole('heading', { name: 'Move a collection onto a server' }) })
    const opening = app.waitForEvent('window')
    await moving.getByRole('button', { name: 'Open Team' }).click()
    await (await opening).getByText('Team server').waitFor()
    await manage.getByLabel('Server').selectOption({ label: 'Choose a server' })
    await manage.getByLabel('Server').selectOption({ label: 'Team' })
    const into = manage.getByLabel('Into its collection')
    await into.waitFor()
    expect(await into.locator('option').allTextContents()).toEqual(['Choose where', 'Handbook'])
    await into.selectOption({ label: 'Handbook' })
    await manage.getByRole('button', { name: 'Move…' }).click()
    await manage.getByRole('dialog').getByRole('button', { name: 'Move' }).click()
    await manage.getByText(/is on the server now, and read-only here/).waitFor()

    expect(sent).toHaveLength(1)
    expect(sent[0]?.includes(Buffer.from('First steps.md'))).toBe(true)
    const listed: unknown = await local.evaluate(async (): Promise<unknown> =>
      (await fetch('/api/collections')).json(),
    )
    expect(listed).toMatchObject({
      collections: [
        { id: collection, archived: true, movedTo: `${remoteUrl}/collections/r-handbook` },
      ],
    })
    await app.close()
    remote.close()
  }, 120_000)
})
