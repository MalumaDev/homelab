import { execFileSync, execSync } from 'node:child_process'
import { chmodSync, existsSync, mkdtempSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { _electron as electron, type Page } from 'playwright'
import { describe, expect, test } from 'vitest'

// The Windows installer and the Linux AppImage as a person runs them (S12 step 8, decision-31 point 5): installed for this account into a
// folder of its own, started, the person in with no sign-in, a collection and a document written, removed again.
// Only with `HOMELAB_INSTALLER` naming the installer `make desktop` built: building one downloads Electron and
// the installer's tools, too slow for every check.
const installer = process.env['HOMELAB_INSTALLER'] ?? ''

// In with no sign-in, and writing: this computer's server answers the window as its one person.
const signedInAndWriting = async (window: Page) => {
  await window.getByRole('button', { name: /^Notifications/ }).waitFor({ timeout: 60_000 })
  return window.evaluate(async () => {
    const json = { 'content-type': 'application/json' }
    const capabilities: unknown = await (await fetch('/api/capabilities')).json()
    const made: unknown = await (
      await fetch('/api/collections', {
        method: 'POST',
        headers: json,
        body: JSON.stringify({ name: 'Notes', kind: 'shared' }),
      })
    ).json()
    const document = await fetch(
      `/api/collections/${String(Reflect.get(Object(made), 'id'))}/documents`,
      { method: 'POST', headers: json, body: JSON.stringify({ title: 'First' }) },
    )
    const local: unknown = Reflect.get(Object(capabilities), 'local')
    return { local, document: document.status }
  })
}

describe('the installed desktop app', () => {
  // On Linux, the AppImage runs where it lies; in the container, with no namespaces for Chromium's sandbox.
  test.skipIf(installer === '' || process.platform !== 'linux')(
    'the AppImage starts its own server with the Node it carries, signs the person in, and writes',
    async () => {
      chmodSync(installer, 0o755)
      const app = await electron.launch({
        executablePath: installer,
        args: [
          `--user-data-dir=${mkdtempSync(join(tmpdir(), 'homelab-installed-data-'))}`,
          '--lang=en-US',
          '--no-sandbox',
        ],
        env: { ...process.env, HOMELAB_DESKTOP_PORT: '41797' },
      })
      expect(await signedInAndWriting(await app.firstWindow())).toEqual({
        local: true,
        document: 201,
      })
      await app.close()
    },
    180_000,
  )

  test.skipIf(installer === '' || process.platform !== 'win32')(
    'it installs, starts its own server with the Node it carries, signs the person in, writes, and uninstalls',
    async () => {
      const folder = join(mkdtempSync(join(tmpdir(), 'homelab-installed-')), 'homelab')
      // NSIS: silent, into the folder given, which must come last and unquoted.
      execSync(`"${installer}" /S /D=${folder}`)
      expect(existsSync(join(folder, 'homelab.exe'))).toBe(true)
      expect(existsSync(join(folder, 'resources', 'node', 'node.exe'))).toBe(true)
      const app = await electron.launch({
        executablePath: join(folder, 'homelab.exe'),
        args: [
          `--user-data-dir=${mkdtempSync(join(tmpdir(), 'homelab-installed-data-'))}`,
          '--lang=en-US',
        ],
        env: { ...process.env, HOMELAB_DESKTOP_PORT: '41797' },
      })
      expect(await signedInAndWriting(await app.firstWindow())).toEqual({
        local: true,
        document: 201,
      })
      await app.close()
      const uninstaller = readdirSync(folder).find((name) => name.startsWith('Uninstall'))
      execFileSync(join(folder, uninstaller ?? 'Uninstall homelab.exe'), ['/S'])
    },
    180_000,
  )
})
