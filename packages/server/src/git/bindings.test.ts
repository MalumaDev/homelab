import { describe, expect, test } from 'vitest'
import { indexPending } from '../search/search-index.ts'
import { field } from '../test/app.ts'
import { gitHost } from '../test/git-host.ts'
import { idOf, team } from '../test/team.ts'

const token = 'tok-bind-8c41f0e2d9'

const setUp = async () => {
  const context = await team()
  const host = await gitHost(token)
  const { as, call } = context
  // A git collection, shared by an administrator or personal to its maker.
  const gitCollection = async (account: string, kind: 'shared' | 'personal', name = 'Handbook') =>
    idOf(await call(as(account), 'POST', '/api/collections', { name, kind, storage: 'git' }))
  const credential = async (account: string, given = token) =>
    idOf(
      await call(as(account), 'POST', '/api/credentials', {
        name: 'Host token',
        kind: 'token',
        token: given,
      }),
    )
  const bind = async (account: string, collection: string, body: object) =>
    call(as(account), 'POST', `/api/collections/${collection}/binding`, body)
  const titles = async (account: string, collection: string) => {
    const list = field(
      (await call(as(account), 'GET', `/api/collections/${collection}/documents`)).json(),
      'documents',
    )
    return Array.isArray(list) ? list.map((each: unknown) => String(field(each, 'title'))) : []
  }
  const document = async (account: string, collection: string, title: string) =>
    idOf(await call(as(account), 'POST', `/api/collections/${collection}/documents`, { title }))
  // A role in a collection, given as its administrator gives it (FR-A-07).
  const grantRole = async (collection: string, right: string, group: string) =>
    call(as('sub-admin'), 'PUT', `/api/collections/${collection}/roles`, {
      roles: [{ right, subject: { kind: 'group', name: group } }],
    })
  return { ...context, host, gitCollection, credential, bind, titles, document, grantRole }
}

// Collections bound to a branch of an external repository (FR-G-01, FR-G-04, FR-G-06).
describe('git collections bound to a repository', { timeout: 20_000 }, () => {
  test('AC-G-01-2 the owner of a personal collection binds it with a token of their own, no administrator involved; anyone else is refused', async () => {
    const { host, gitCollection, credential, bind, document } = await setUp()
    await host.repository('notes')
    const mine = await gitCollection('sub-writer', 'personal', 'Notes')
    await document('sub-writer', mine, 'Ideas')
    const body = {
      address: host.address('notes'),
      branch: 'main',
      credentialId: await credential('sub-writer'),
    }
    expect(
      (await bind('sub-reader', mine, { ...body, credentialId: await credential('sub-reader') }))
        .statusCode,
    ).toBe(404)
    expect(
      (await bind('sub-admin', mine, { ...body, credentialId: await credential('sub-admin') }))
        .statusCode,
    ).toBe(404)
    const bound = await bind('sub-writer', mine, body)
    expect(bound.statusCode).toBe(201)
    expect(await host.file('notes', 'docs/Ideas.md')).toMatch(/title: Ideas/)
    // The host's secret shown once, when made; the token never.
    expect(String(field(bound.json(), 'hookSecret'))).toMatch(/^[A-Za-z0-9_-]{40,}$/)
    expect(JSON.stringify(bound.json())).not.toContain(token)
  })

  test('AC-G-01-4 a folder holding files and a part with none: the files are its documents, found by search (AC-F-01-2)', async () => {
    const { as, call, db, host, gitCollection, credential, bind, titles } = await setUp()
    await host.repository('handbook', {
      'README.md': '# Code\n',
      'docs/Setup.md': '---\ntitle: Setup\n---\n\nInstall the frobnicator first.\n',
    })
    const shared = await gitCollection('sub-admin', 'shared')
    const bound = await bind('sub-admin', shared, {
      address: host.address('handbook'),
      branch: 'main',
      credentialId: await credential('sub-admin'),
    })
    expect(bound.statusCode).toBe(201)
    expect(await titles('sub-admin', shared)).toEqual(['Setup'])
    // The branch's earlier commits are still in its history, and its files outside the folder untouched.
    expect(await host.log('handbook')).toContain('Someone|Start')
    expect(await host.file('handbook', 'README.md')).toBe('# Code')
    await indexPending(db)
    const found = await call(as('sub-admin'), 'GET', '/api/search?words=frobnicator')
    expect(JSON.stringify(found.json())).toContain('Setup')
  })

  test('AC-G-01-4 a folder holding files and a part holding documents: refused, saying both hold some', async () => {
    const { host, gitCollection, credential, bind, document } = await setUp()
    await host.repository('handbook', { 'docs/Setup.md': '---\ntitle: Setup\n---\n\nText.\n' })
    const shared = await gitCollection('sub-admin', 'shared')
    await document('sub-admin', shared, 'Guide')
    const refused = await bind('sub-admin', shared, {
      address: host.address('handbook'),
      branch: 'main',
      credentialId: await credential('sub-admin'),
    })
    expect(refused.statusCode).toBe(409)
    expect(field(refused.json(), 'code')).toBe('both_hold_documents')
    expect(await host.file('handbook', 'docs/Guide.md')).toBeUndefined()
  })

  test('AC-G-01-4 an empty folder takes the part’s documents, the branch’s earlier commits kept, in the folder named', async () => {
    const { host, gitCollection, credential, bind, document } = await setUp()
    await host.repository('site', { 'src/index.html': '<p>Hi</p>\n' })
    const shared = await gitCollection('sub-admin', 'shared')
    await document('sub-admin', shared, 'Guide')
    const bound = await bind('sub-admin', shared, {
      address: host.address('site'),
      branch: 'main',
      folder: 'site/handbook',
      credentialId: await credential('sub-admin'),
    })
    expect(bound.statusCode).toBe(201)
    expect(await host.file('site', 'site/handbook/Guide.md')).toMatch(/title: Guide/)
    expect(await host.file('site', 'docs/Guide.md')).toBeUndefined()
    expect(await host.file('site', 'src/index.html')).toBe('<p>Hi</p>')
    expect(await host.log('site')).toContain('Someone|Start')
  })

  test('AC-G-01-3 the branch changed: the next sync uses it', async () => {
    const { as, call, host, gitCollection, credential, bind, document } = await setUp()
    await host.repository('handbook')
    const shared = await gitCollection('sub-admin', 'shared')
    await document('sub-admin', shared, 'Guide')
    const credentialId = await credential('sub-admin')
    await bind('sub-admin', shared, {
      address: host.address('handbook'),
      branch: 'main',
      credentialId,
    })
    const changed = await call(as('sub-admin'), 'PUT', `/api/collections/${shared}/binding`, {
      address: host.address('handbook'),
      branch: 'release',
      credentialId,
    })
    expect(changed.statusCode).toBe(204)
    expect(await host.file('handbook', 'docs/Guide.md', 'release')).toMatch(/title: Guide/)
  })

  test('only the system’s administrators bind a shared collection, with a credential they may use; one binding per collection; the token never read back', async () => {
    const { as, call, host, gitCollection, credential, bind } = await setUp()
    await host.repository('handbook')
    const shared = await gitCollection('sub-admin', 'shared')
    const body = { address: host.address('handbook'), branch: 'main' }
    expect(
      (
        await bind('sub-coll-admin', shared, {
          ...body,
          credentialId: await credential('sub-coll-admin'),
        })
      ).statusCode,
    ).toBe(404)
    // Another member's credential, not shared with the administrator.
    expect(
      (await bind('sub-admin', shared, { ...body, credentialId: await credential('sub-writer') }))
        .statusCode,
    ).toBe(400)
    expect(
      (
        await bind('sub-admin', shared, {
          ...body,
          address: 'file:///etc',
          credentialId: await credential('sub-admin'),
        })
      ).statusCode,
    ).toBe(400)
    const credentialId = await credential('sub-admin')
    expect((await bind('sub-admin', shared, { ...body, credentialId })).statusCode).toBe(201)
    expect((await bind('sub-admin', shared, { ...body, credentialId })).statusCode).toBe(409)
    const read = await call(as('sub-admin'), 'GET', `/api/collections/${shared}/binding`)
    expect(read.statusCode).toBe(200)
    expect(read.json()).toMatchObject({
      address: host.address('handbook'),
      branch: 'main',
      details: { folder: 'docs', credential: { kind: 'token' } },
    })
    expect(JSON.stringify(read.json())).not.toContain(token)
    expect(JSON.stringify(read.json())).not.toContain('hookSecret')
  })

  test('AC-G-17-1 a writer reads the repository, branch and last sync, no credential detail; an administrator also the folder, the credential’s kind, the last push, call and error', async () => {
    const { as, call, host, gitCollection, credential, bind, grantRole } = await setUp()
    await host.repository('handbook')
    const shared = await gitCollection('sub-admin', 'shared')
    await grantRole(shared, 'edit', 'editors')
    await bind('sub-admin', shared, {
      address: host.address('handbook'),
      branch: 'main',
      folder: 'handbook',
      credentialId: await credential('sub-admin'),
    })
    const writer = await call(as('sub-writer'), 'GET', `/api/collections/${shared}/binding`)
    expect(writer.statusCode).toBe(200)
    expect(writer.json()).toMatchObject({
      address: host.address('handbook'),
      branch: 'main',
      details: null,
    })
    expect(typeof field(writer.json(), 'fetchedAt')).toBe('string')
    expect(JSON.stringify(writer.json())).not.toMatch(/handbook"|token|pushedAt/)
    const admin = await call(as('sub-admin'), 'GET', `/api/collections/${shared}/binding`)
    expect(admin.json()).toMatchObject({
      details: { folder: 'handbook', credential: { kind: 'token' }, calledAt: null, error: null },
    })
    expect(typeof field(field(admin.json(), 'details'), 'pushedAt')).toBe('string')
    expect(
      (await call(as('sub-outsider'), 'GET', `/api/collections/${shared}/binding`)).statusCode,
    ).toBe(404)
  })

  test('a credential deleted stops the bindings that use it, which its owner sees listed first', async () => {
    const { as, call, host, gitCollection, credential, bind } = await setUp()
    await host.repository('handbook')
    const shared = await gitCollection('sub-admin', 'shared', 'Handbook')
    const credentialId = await credential('sub-admin')
    await bind('sub-admin', shared, {
      address: host.address('handbook'),
      branch: 'main',
      credentialId,
    })
    const listed = await call(as('sub-admin'), 'GET', '/api/credentials')
    expect(field(field(listed.json(), 'credentials'), '0')).toMatchObject({
      usedBy: [{ id: shared, name: 'Handbook' }],
      sharing: { members: [], groups: [] },
    })
    expect(
      (await call(as('sub-admin'), 'DELETE', `/api/credentials/${credentialId}`)).statusCode,
    ).toBe(204)
    const read = await call(as('sub-admin'), 'GET', `/api/collections/${shared}/binding`)
    expect(field(field(read.json(), 'details'), 'credential')).toBeNull()
  })

  test('the administration lists every shared collection’s binding, its state and last check; to administrators only', async () => {
    const { as, call, host, gitCollection, credential, bind } = await setUp()
    await host.repository('handbook')
    await host.repository('notes')
    const shared = await gitCollection('sub-admin', 'shared', 'Handbook')
    await bind('sub-admin', shared, {
      address: host.address('handbook'),
      branch: 'main',
      credentialId: await credential('sub-admin'),
    })
    const mine = await gitCollection('sub-writer', 'personal', 'Notes')
    await bind('sub-writer', mine, {
      address: host.address('notes'),
      branch: 'main',
      credentialId: await credential('sub-writer'),
    })
    const listed = await call(as('sub-admin'), 'GET', '/api/bindings')
    expect(listed.statusCode).toBe(200)
    expect(listed.json()).toMatchObject({
      bindings: [
        {
          collection: { id: shared, name: 'Handbook' },
          address: host.address('handbook'),
          branch: 'main',
          folder: 'docs',
          error: null,
        },
      ],
    })
    expect(typeof field(field(field(listed.json(), 'bindings'), '0'), 'fetchedAt')).toBe('string')
    expect(JSON.stringify(listed.json())).not.toContain('Notes')
    expect((await call(as('sub-writer'), 'GET', '/api/bindings')).statusCode).toBe(403)
  })

  test('AC-G-06-1 a bound collection is read only by whom its roles let', async () => {
    const { as, call, host, gitCollection, credential, bind } = await setUp()
    await host.repository('handbook', { 'docs/Setup.md': '---\ntitle: Setup\n---\n\nText.\n' })
    const shared = await gitCollection('sub-admin', 'shared')
    await bind('sub-admin', shared, {
      address: host.address('handbook'),
      branch: 'main',
      credentialId: await credential('sub-admin'),
    })
    expect(
      (await call(as('sub-outsider'), 'GET', `/api/collections/${shared}/documents`)).statusCode,
    ).toBe(404)
  })
})
