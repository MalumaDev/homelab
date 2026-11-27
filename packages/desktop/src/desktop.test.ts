import { execSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { request } from 'node:http'
import { createRequire } from 'node:module'
import { networkInterfaces, tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'
import { beforeAll, describe, expect, test } from 'vitest'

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
  test('AC-G-24-1 it starts the server on the loopback address and opens it; another host is refused; nothing answers elsewhere; it stops with the app', async () => {
    const app = await electron.launch({
      executablePath: executable,
      args: [folder],
      env: {
        ...process.env,
        HOMELAB_NODE: process.execPath,
        HOMELAB_DESKTOP_PORT: String(port),
        HOMELAB_DESKTOP_DATA: mkdtempSync(join(tmpdir(), 'homelab-desktop-')),
      },
    })
    const window = await app.firstWindow()
    await window.waitForURL(`${address}/**`, { timeout: 30_000 })
    await expect.poll(async () => window.title()).toMatch(/homelab/)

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
  }, 90_000)
})
