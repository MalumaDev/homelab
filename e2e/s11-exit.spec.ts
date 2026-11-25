// S11's exit, as an installation with local accounts only meets it (docs/plans/s11-local-accounts.md): the first
// administrator made with the code from the server's log, an account made with a temporary password, its member
// asked for their own before anything else, the account disabled and refused; on every browser and size of
// playwright.config.ts, with an accessibility check on every screen (NFR-020). Each test starts its own server, on a
// fresh data directory and a free port: the suite's shared one signs in through the provider only.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { AxeBuilder } from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'
import packageJson from '../packages/server/package.json' with { type: 'json' }
import { buildApp } from '../packages/server/src/app.ts'
import { loadConfig } from '../packages/server/src/config/config.ts'
import { migrate, openDatabase } from '../packages/server/src/storage/database.ts'
import { migrations } from '../packages/server/src/storage/migrations/index.ts'
import { signedIn } from './home.ts'
import { test } from './policy.ts'

const accessible = async (page: Page): Promise<void> => {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(result.violations.map((violation) => violation.id)).toEqual([])
}

const freePort = async (): Promise<number> =>
  new Promise((resolve) => {
    const probe = createServer()
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address()
      const port = typeof address === 'object' && address !== null ? address.port : 0
      probe.close(() => {
        resolve(port)
      })
    })
  })

// A server with local accounts only, its log kept for the setup code.
const localOnly = async () => {
  const port = await freePort()
  const dataDir = mkdtempSync(join(tmpdir(), 'homelab-e2e-s11-'))
  const logs: string[] = []
  const config = loadConfig(
    {
      HOMELAB_PUBLIC_URL: `http://localhost:${String(port)}`,
      HOMELAB_DATA_DIR: dataDir,
      HOMELAB_HOST: '127.0.0.1',
      HOMELAB_PORT: String(port),
      HOMELAB_LOG_LEVEL: 'warn',
      HOMELAB_LOCAL_ACCOUNTS: 'true',
      HOMELAB_ADMIN_GROUP: 'kb-admins',
      HOMELAB_SIGN_IN_LIMIT: '1000',
    },
    (path) => readFileSync(path, 'utf8'),
  )
  const db = openDatabase(join(dataDir, 'homelab.db'))
  await migrate(db, migrations)
  const app = await buildApp({
    config,
    // The built client's own release, else it takes the server for a newer one (NFR-044).
    release: packageJson.version,
    db,
    logStream: {
      write: (line) => {
        logs.push(line)
      },
    },
  })
  await app.listen({ host: config.host, port })
  const code = /first administrator.*code ([\w-]{16,})/.exec(logs.join('\n'))?.[1] ?? ''
  return {
    url: `http://localhost:${String(port)}`,
    code,
    close: async () => {
      await app.close()
      await db.destroy()
      rmSync(dataDir, { recursive: true, force: true })
    },
  }
}

const signOut = async (page: Page, name: string): Promise<void> => {
  await page.getByRole('button', { name: `Account: ${name}` }).click()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('heading', { name: 'You are signed out' })).toBeVisible()
}

const signIn = async (page: Page, username: string, password: string): Promise<void> => {
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: /^Sign in/ }).click()
}

test('AC-A-01-2 AC-A-21-1 AC-A-21-2 AC-A-21-3 AC-A-22-2 AC-A-23-1 local accounts only: the first administrator from the log, an account made, its temporary password changed first, then disabled', async ({
  page,
}) => {
  const server = await localOnly()
  try {
    // No session: the sign-in page, with no provider, offering the first start.
    await page.goto(`${server.url}/collections`)
    await expect(page).toHaveURL(/\/sign-in\?returnTo=%2Fcollections$/)
    await expect(page.getByRole('link', { name: /provider/ })).toHaveCount(0)
    await accessible(page)
    await page.getByRole('link', { name: 'First start: make the first administrator' }).click()

    // The first administrator, with the code from the log.
    await expect(page.getByRole('heading', { name: 'The first administrator' })).toBeVisible()
    await accessible(page)
    await page.getByLabel('Code from the log').fill(server.code)
    await page.getByLabel('Username').fill('root')
    await page.getByLabel('Name', { exact: true }).fill('Root Example')
    await page.getByLabel(/^Password/).fill('the first long password')
    await page.getByRole('button', { name: 'Make the administrator' }).click()
    await signedIn(page)

    // An account made, with a group typed and a temporary password.
    await page.goto(`${server.url}/admin/members`)
    await page.getByRole('button', { name: 'New account' }).click()
    const made = page.getByRole('dialog', { name: 'New account' })
    await made.getByLabel('Username').fill('nina')
    await made.getByLabel('Name', { exact: true }).fill('Nina Example')
    await made.getByLabel(/Other groups/).fill('editors')
    await made.getByLabel(/Temporary password/).fill('a temporary password')
    await accessible(page)
    await made.getByRole('button', { name: 'Make the account' }).click()
    await expect(made).toBeHidden()
    await expect(page.getByRole('row', { name: /Nina Example/ })).toContainText('nina')
    await accessible(page)
    await signOut(page, 'Root Example')

    // Her first sign-in asks for her own password before anything else.
    await signIn(page, 'nina', 'a temporary password')
    await expect(page.getByRole('heading', { name: 'Choose your own password' })).toBeVisible()
    await accessible(page)
    await page.getByLabel('Temporary password').fill('a temporary password')
    await page.getByLabel(/New password/).fill('her own long password')
    await page.getByRole('button', { name: 'Save the password' }).click()
    await signedIn(page)
    await signOut(page, 'Nina Example')

    // Disabled by the administrator, she signs in no more.
    await signIn(page, 'root', 'the first long password')
    await signedIn(page)
    await page.goto(`${server.url}/admin/members`)
    const row = page.getByRole('row', { name: /Nina Example/ })
    await row.getByRole('button', { name: 'Disable Nina Example' }).click()
    await expect(row).toContainText('Disabled')
    // Never their own (AC-A-21-3).
    await expect(page.getByRole('button', { name: 'Disable Root Example' })).toHaveCount(0)
    await signOut(page, 'Root Example')
    await signIn(page, 'nina', 'her own long password')
    await expect(page.getByRole('alert')).toContainText('The username or the password is wrong')
    await accessible(page)
  } finally {
    await server.close()
  }
})
