import { describe, expect, test } from 'vitest'
import { ConfigError, loadConfig } from './config/config.ts'
import type { GitState } from './git/git-store.ts'
import { field, start } from './test/app.ts'
import { team } from './test/team.ts'

// The server as the desktop app runs it (S12 steps 3 and 4, FR-G-23 to FR-G-25, decision-31): on the computer's
// loopback address only, answering only requests that name it, so that a page elsewhere reaching it by another name
// (DNS rebinding) is refused; one person, signed in by the secret the app gives its window at each launch.
const secret = 'synthetic-desktop-secret-for-tests-0123456789'
const desktop = {
  HOMELAB_PUBLIC_URL: 'http://127.0.0.1:41780',
  HOMELAB_HOST: '127.0.0.1',
  HOMELAB_PORT: '41780',
  HOMELAB_DESKTOP: 'true',
  HOMELAB_DESKTOP_SECRET: secret,
}
const loopback = '127.0.0.1:41780'
const window = { host: loopback, cookie: `homelab_desktop=${secret}` }

const local = async (git: () => GitState = () => 'usable') => {
  const { server } = await start(undefined, desktop, undefined, undefined, undefined, git)
  const call = async (
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    url: string,
    headers: Readonly<Record<string, string>> = window,
    payload?: object,
  ) => server.inject({ method, url, headers, ...(payload === undefined ? {} : { payload }) })
  return { server, call }
}

describe('the server in the desktop app', () => {
  test('AC-G-24-1 a request naming another host is refused; one naming the local address answers', async () => {
    const { server } = await start(undefined, desktop)
    const asked = async (host: string) =>
      (await server.inject({ url: '/health/live', headers: { host } })).statusCode
    expect(await asked('127.0.0.1:41780')).toBe(200)
    expect(await asked('evil.example.test:41780')).toBe(403)
    expect(await asked('localhost:41780')).toBe(403)
    expect(await asked('127.0.0.1:41781')).toBe(403)
  })

  test('AC-G-24-1 a request from another origin is refused, a read too; the window’s own and none answer', async () => {
    const { call } = await local()
    expect(
      (await call('GET', '/api/me', { ...window, origin: 'https://evil.example.test' })).statusCode,
    ).toBe(403)
    expect(
      (await call('GET', '/api/me', { ...window, origin: 'http://127.0.0.1:41780' })).statusCode,
    ).toBe(200)
    expect((await call('GET', '/api/me')).statusCode).toBe(200)
  })

  test('AC-G-24-1 it refuses to start listening anywhere but the loopback address, or without the window’s secret', () => {
    const settings = { HOMELAB_DATA_DIR: '/data', ...desktop }
    expect(() => loadConfig({ ...settings, HOMELAB_HOST: '0.0.0.0' }, () => '')).toThrow(
      ConfigError,
    )
    expect(() =>
      loadConfig({ ...settings, HOMELAB_PUBLIC_URL: 'https://kb.example.test' }, () => ''),
    ).toThrow(ConfigError)
    expect(() => loadConfig({ ...settings, HOMELAB_DESKTOP_SECRET: 'short' }, () => '')).toThrow(
      ConfigError,
    )
    // No way of signing in to set up: the window's secret is the one.
    const config = loadConfig(settings, () => '')
    expect(config.desktop).toBe(true)
    expect(config.localAccounts).toBe(false)
    expect(config.oidc).toBeUndefined()
  })

  test('AC-G-23-1 the window is in with no sign-in, its only member and administrator, and creates a collection; without the secret no one is', async () => {
    const { call } = await local()
    const me = await call('GET', '/api/me')
    expect(me.statusCode).toBe(200)
    expect(field(me.json(), 'isAdmin')).toBe(true)
    expect((await call('GET', '/api/me', { host: loopback })).statusCode).toBe(401)
    expect(
      (await call('GET', '/api/me', { host: loopback, cookie: 'homelab_desktop=not-the-secret' }))
        .statusCode,
    ).toBe(401)
    const page = await call('GET', '/', { host: loopback })
    expect(page.statusCode).toBe(302)
    const made = await call('POST', '/api/collections', window, {
      name: 'Notes',
      kind: 'shared',
    })
    expect(made.statusCode).toBe(201)
    // The same member at the next launch, with that launch's secret.
    expect(field((await call('GET', '/api/me')).json(), 'id')).toBe(field(me.json(), 'id'))
  })

  test('AC-G-23-2 groups, roles for others, public links, invitations, access requests, the members’ administration, emergency access and signing in are refused', async () => {
    const { call } = await local()
    const asked: readonly (readonly ['GET' | 'POST' | 'PUT' | 'DELETE', string])[] = [
      ['GET', '/api/directory?q=a'],
      ['GET', '/api/collections/c1/roles'],
      ['PUT', '/api/collections/c1/roles'],
      ['POST', '/api/collections/c1/invitations'],
      ['GET', '/api/invitations'],
      ['POST', '/api/collections/c1/leave'],
      ['PUT', '/api/documents/d1/permissions'],
      ['POST', '/api/documents/d1/share'],
      ['GET', '/api/shares'],
      ['GET', '/api/public/shares/t1'],
      ['POST', '/api/documents/d1/access-requests'],
      ['POST', '/api/collections/c1/sharing-request'],
      ['GET', '/api/admin/sharing-requests'],
      ['GET', '/api/admin/members'],
      ['GET', '/api/admin/personal-collections'],
      ['GET', '/auth/login'],
      ['POST', '/auth/logout'],
    ]
    const refused = []
    for (const [method, url] of asked) {
      const answer = await call(method, url, window, method === 'GET' ? undefined : {})
      refused.push(
        `${method} ${url} ${String(answer.statusCode)} ${String(field(answer.json(), 'code'))}`,
      )
    }
    expect(refused).toEqual(asked.map(([method, url]) => `${method} ${url} 403 not-in-local-mode`))
    const shared = await call('POST', '/api/collections', window, {
      name: 'Team',
      kind: 'shared',
      roles: [{ right: 'read', subject: { kind: 'group', name: 'readers' } }],
    })
    expect(field(shared.json(), 'code')).toBe('not-in-local-mode')
  })

  test('AC-G-25-1 with no git, or one not fixed, a git collection is refused with what to do and nothing is created; with a fixed git, created', async () => {
    let git: GitState = 'missing'
    const { call } = await local(() => git)
    const asGit = { name: 'Notes in git', kind: 'shared', storage: 'git' }
    const capabilities = async (): Promise<unknown> =>
      (await call('GET', '/api/capabilities')).json()
    expect(await capabilities()).toEqual({ local: true, git: 'missing' })
    const missing = await call('POST', '/api/collections', window, asGit)
    expect([missing.statusCode, field(missing.json(), 'code')]).toEqual([409, 'git-missing'])
    git = 'outdated'
    const outdated = await call('POST', '/api/collections', window, asGit)
    expect([outdated.statusCode, field(outdated.json(), 'code')]).toEqual([409, 'git-outdated'])
    expect((await call('GET', '/api/collections')).json()).toEqual({ collections: [] })
    git = 'usable'
    expect(await capabilities()).toEqual({ local: true, git: 'usable' })
    expect((await call('POST', '/api/collections', window, asGit)).statusCode).toBe(201)
    // A database collection needs no git.
    git = 'missing'
    const plain = await call('POST', '/api/collections', window, { name: 'Plain', kind: 'shared' })
    expect(plain.statusCode).toBe(201)
  })

  test('AC-G-27-1 a collection moved onto a server: archived, read-only, with a link to where it went; audited', async () => {
    const { call } = await local()
    const made = await call('POST', '/api/collections', window, { name: 'Notes', kind: 'shared' })
    const id = String(field(made.json(), 'id'))
    const to = 'https://kb.example.test/collections/c-remote'
    const moved = await call('PUT', `/api/collections/${id}/moved`, window, { to })
    expect(moved.statusCode).toBe(204)
    const listed: unknown = field((await call('GET', '/api/collections')).json(), 'collections')
    expect(listed).toMatchObject([{ id, archived: true, movedTo: to }])
    // Read-only: nothing new is written there.
    const added = await call('POST', `/api/collections/${id}/documents`, window, { title: 'More' })
    expect(added.statusCode).toBe(403)
    const audit = await call('GET', '/api/audit')
    expect(JSON.stringify(audit.json())).toContain('collection.move')
    // Only an http or https address; a collection moved once stays where it went.
    expect(
      (await call('PUT', `/api/collections/${id}/moved`, window, { to: 'javascript:alert(1)' }))
        .statusCode,
    ).toBe(400)
    expect((await call('PUT', `/api/collections/${id}/moved`, window, { to })).statusCode).toBe(409)
  })

  test('a collection is moved only in the desktop app, by who administers it (NFR-015)', async () => {
    const { as, call, team: collection } = await team()
    const to = { to: 'https://kb.example.test/collections/c-remote' }
    expect(
      (await call(as('sub-admin'), 'PUT', `/api/collections/${collection}/moved`, to)).statusCode,
    ).toBe(404)
    const alone = await local()
    expect((await alone.call('PUT', '/api/collections/none/moved', window, to)).statusCode).toBe(
      404,
    )
    expect(
      (await alone.call('PUT', '/api/collections/none/moved', { host: loopback }, to)).statusCode,
    ).toBe(401)
  })

  test('the capabilities: the window’s; no session, none; not an agent’s (NFR-015)', async () => {
    const { call } = await local()
    expect((await call('GET', '/api/capabilities')).statusCode).toBe(200)
    expect((await call('GET', '/api/capabilities', { host: loopback })).statusCode).toBe(401)
    expect(
      (await call('GET', '/api/capabilities', { host: loopback, authorization: 'Bearer unknown' }))
        .statusCode,
    ).toBe(401)
  })

  test('a server not in the desktop app answers whatever host it is asked by, and says it is not local', async () => {
    const { as, call } = await team()
    const capabilities = await call(as('sub-reader'), 'GET', '/api/capabilities')
    expect(capabilities.json()).toEqual({ local: false, git: 'usable' })
    const { server } = await start()
    const response = await server.inject({
      url: '/health/live',
      headers: { host: 'other.example.test' },
    })
    expect(response.statusCode).toBe(200)
    expect(
      (await server.inject({ url: '/api/capabilities', headers: { host: 'other.example.test' } }))
        .statusCode,
    ).toBe(401)
  })
})
