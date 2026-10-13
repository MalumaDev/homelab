import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { sql } from 'kysely'
import { describe, expect, test } from 'vitest'
import { start } from '../test/app.ts'
import { identityProvider, signIn } from '../test/identity-provider.ts'

const setUp = async () => {
  const idp = await identityProvider()
  idp.accounts.set('sub-member', { name: 'Member', groups: ['staff'] })
  idp.accounts.set('sub-other', { name: 'Other member' })
  idp.accounts.set('sub-admin', { name: 'Admin', groups: ['kb-admins'] })
  idp.accounts.set('sub-admin-2', { name: 'Second admin', groups: ['kb-admins'] })
  const { server, db, dataDir } = await start(idp.issuer)
  const as = async (account: string) => (await signIn(server, idp, account)).session?.value ?? ''
  const call = async (
    session: string,
    method: 'GET' | 'POST' | 'PATCH',
    url: string,
    body?: Readonly<Record<string, unknown>>,
  ) =>
    server.inject({
      method,
      url,
      cookies: { homelab_session: session },
      ...(body === undefined ? {} : { body }),
    })
  return { server, db, dataDir, as, call }
}

const idOf = (response: { readonly json: () => unknown }): string => {
  const body = response.json()
  return typeof body === 'object' && body !== null ? String(Reflect.get(body, 'id')) : ''
}

describe('collections', () => {
  test('AC-B-16-1 any member creates a personal collection, stored in the database, theirs alone', async () => {
    const { as, call } = await setUp()
    const member = await as('sub-member')
    const created = await call(member, 'POST', '/api/collections', {
      name: 'Notes',
      kind: 'personal',
    })
    expect(created.statusCode).toBe(201)
    expect(created.json()).toMatchObject({ name: 'Notes', kind: 'personal', storage: 'database' })
    const mine = await call(member, 'GET', '/api/collections')
    expect(mine.json()).toMatchObject({ collections: [{ name: 'Notes' }] })
    const other = await call(await as('sub-other'), 'GET', '/api/collections')
    expect(other.json()).toEqual({ collections: [] })
  })

  test('AC-A-06-3 an administrator receives nothing of a personal collection, by list or by address', async () => {
    const { as, call } = await setUp()
    const member = await as('sub-member')
    const notes = idOf(
      await call(member, 'POST', '/api/collections', { name: 'Notes', kind: 'personal' }),
    )
    const page = idOf(
      await call(member, 'POST', `/api/collections/${notes}/documents`, { title: 'Diary' }),
    )
    const admin = await as('sub-admin')
    expect((await call(admin, 'GET', '/api/collections')).json()).toEqual({ collections: [] })
    expect((await call(admin, 'GET', `/api/collections/${notes}/documents`)).statusCode).toBe(404)
    expect((await call(admin, 'GET', `/api/documents/${page}`)).statusCode).toBe(404)
  })

  test('AC-B-01-1 an administrator creates a shared database collection; a member may not', async () => {
    const { as, call } = await setUp()
    const admin = await as('sub-admin')
    const shared = await call(admin, 'POST', '/api/collections', { name: 'Team', kind: 'shared' })
    expect(shared.statusCode).toBe(201)
    expect(shared.json()).toMatchObject({ kind: 'shared', storage: 'database' })
    const refused = await call(await as('sub-member'), 'POST', '/api/collections', {
      name: 'Mine',
      kind: 'shared',
    })
    expect(refused.statusCode).toBe(403)
  })

  test('AC-A-06-2 a member outside the administrator group cannot use an administration function', async () => {
    const { as, call } = await setUp()
    const response = await call(await as('sub-member'), 'POST', '/api/collections', {
      name: 'Team',
      kind: 'shared',
    })
    expect(response.statusCode).toBe(403)
    expect(response.json()).toMatchObject({ code: 'forbidden' })
  })

  test('AC-B-01-1 an administrator creates a git collection: listed as git, its repository made with its first commit', async () => {
    const { as, call, db, dataDir } = await setUp()
    const admin = await as('sub-admin')
    const created = await call(admin, 'POST', '/api/collections', {
      name: 'Runbooks',
      kind: 'shared',
      storage: 'git',
    })
    expect(created.statusCode).toBe(201)
    expect(created.json()).toMatchObject({ storage: 'git' })
    const id = idOf(created)
    expect((await call(admin, 'GET', '/api/collections')).body).toContain('"storage":"git"')
    const row = await db
      .selectFrom('collections')
      .select(['storage', 'git_head'])
      .where('id', '=', id)
      .executeTakeFirstOrThrow()
    const repository = join(dataDir, 'repositories', id)
    expect(row).toEqual({
      storage: 'git',
      git_head: execFileSync('git', ['-C', repository, 'rev-parse', 'HEAD'], {
        encoding: 'utf8',
      }).trim(),
    })
    expect(
      execFileSync('git', ['-C', repository, 'log', '--format=%s'], { encoding: 'utf8' }).trim(),
    ).toBe('Create the collection')
  })

  test('a personal collection is not made in git before its owner can bind one (S9)', async () => {
    const { as, call } = await setUp()
    const refused = await call(await as('sub-member'), 'POST', '/api/collections', {
      name: 'Mine',
      kind: 'personal',
      storage: 'git',
    })
    expect(refused.statusCode).toBe(400)
    expect(refused.json()).toMatchObject({
      violations: [{ path: 'storage', code: 'git_shared_only' }],
    })
  })

  test('AC-B-01-2 a collection’s storage cannot be changed', async () => {
    const { as, call } = await setUp()
    const admin = await as('sub-admin')
    for (const storage of ['database', 'git']) {
      const id = idOf(
        await call(admin, 'POST', '/api/collections', { name: storage, kind: 'shared', storage }),
      )
      const other = storage === 'git' ? 'database' : 'git'
      expect(
        (await call(admin, 'PATCH', `/api/collections/${id}`, { storage: other })).statusCode,
      ).toBe(404)
      const listed = JSON.stringify((await call(admin, 'GET', '/api/collections')).json())
      expect(listed).toContain(
        `"id":"${id}","name":"${storage}","kind":"shared","storage":"${storage}"`,
      )
    }
  })
})

describe('documents', () => {
  test('a member creates a document in their collection and reads it, empty', async () => {
    const { as, call } = await setUp()
    const member = await as('sub-member')
    const notes = idOf(
      await call(member, 'POST', '/api/collections', { name: 'Notes', kind: 'personal' }),
    )
    const created = await call(member, 'POST', `/api/collections/${notes}/documents`, {
      title: ' Plan ',
    })
    expect(created.statusCode).toBe(201)
    const read = await call(member, 'GET', `/api/documents/${idOf(created)}`)
    expect(read.json()).toMatchObject({ title: 'Plan', body: '', collectionId: notes })
    const list = await call(member, 'GET', `/api/collections/${notes}/documents`)
    expect(list.json()).toEqual({
      documents: [
        { id: idOf(created), title: 'Plan', hasChildren: false, editable: true, icon: null },
      ],
    })
  })

  test('AC-B-04-2 a title made only of spaces is refused', async () => {
    const { as, call } = await setUp()
    const member = await as('sub-member')
    const notes = idOf(
      await call(member, 'POST', '/api/collections', { name: 'Notes', kind: 'personal' }),
    )
    const blank = await call(member, 'POST', `/api/collections/${notes}/documents`, {
      title: '   ',
    })
    expect(blank.statusCode).toBe(400)
    expect(blank.json()).toMatchObject({ violations: [{ path: 'body/title' }] })
  })

  test('AC-B-04-1 creating at the top level of a collection one may not edit is refused', async () => {
    const { as, call } = await setUp()
    const team = idOf(
      await call(await as('sub-admin'), 'POST', '/api/collections', {
        name: 'Team',
        kind: 'shared',
      }),
    )
    const attempt = await call(
      await as('sub-member'),
      'POST',
      `/api/collections/${team}/documents`,
      {
        title: 'Mine',
      },
    )
    expect(attempt.statusCode).toBe(404)
  })

  test('AC-A-06-1 an administrator reads and edits a shared collection made by another', async () => {
    const { as, call } = await setUp()
    const first = await as('sub-admin')
    const team = idOf(
      await call(first, 'POST', '/api/collections', { name: 'Team', kind: 'shared' }),
    )
    const page = idOf(
      await call(first, 'POST', `/api/collections/${team}/documents`, { title: 'Rules' }),
    )
    const second = await as('sub-admin-2')
    expect((await call(second, 'GET', `/api/documents/${page}`)).statusCode).toBe(200)
    const added = await call(second, 'POST', `/api/collections/${team}/documents`, {
      title: 'More',
    })
    expect(added.statusCode).toBe(201)
  })

  test('AC-D-09-1 a creation whose audit entry cannot be written leaves nothing behind', async () => {
    const { as, call, db } = await setUp()
    const member = await as('sub-member')
    await sql`drop table audit`.execute(db)
    const created = await call(member, 'POST', '/api/collections', {
      name: 'Notes',
      kind: 'personal',
    })
    expect(created.statusCode).toBe(500)
    expect(await db.selectFrom('collections').selectAll().execute()).toEqual([])
  })

  test('every change is in the audit', async () => {
    const { as, call, db } = await setUp()
    const member = await as('sub-member')
    const notes = idOf(
      await call(member, 'POST', '/api/collections', { name: 'Notes', kind: 'personal' }),
    )
    await call(member, 'POST', `/api/collections/${notes}/documents`, { title: 'Plan' })
    const actions = await db.selectFrom('audit').select(['action', 'target_kind']).execute()
    expect(actions.slice(1)).toEqual([
      { action: 'collection.create', target_kind: 'collection' },
      { action: 'document.create', target_kind: 'document' },
    ])
  })
})

describe('authorisation for every S1 endpoint and role (NFR-015)', () => {
  test('no session gets 401 everywhere in the API', async () => {
    const { call } = await setUp()
    const calls = [
      call('', 'GET', '/api/me'),
      call('', 'GET', '/api/collections'),
      call('', 'POST', '/api/collections', { name: 'X', kind: 'personal' }),
      call('', 'GET', '/api/collections/any/documents'),
      call('', 'POST', '/api/collections/any/documents', { title: 'X' }),
      call('', 'GET', '/api/documents/any'),
    ]
    for (const response of await Promise.all(calls)) expect(response.statusCode).toBe(401)
  })

  test('a member reaches only their own collections; an administrator, theirs and the shared ones', async () => {
    const { as, call } = await setUp()
    const member = await as('sub-member')
    const admin = await as('sub-admin')
    const notes = idOf(
      await call(member, 'POST', '/api/collections', { name: 'Notes', kind: 'personal' }),
    )
    const team = idOf(
      await call(admin, 'POST', '/api/collections', { name: 'Team', kind: 'shared' }),
    )
    const own = idOf(
      await call(admin, 'POST', '/api/collections', { name: 'Own', kind: 'personal' }),
    )
    const expectations: readonly (readonly [string, string, number])[] = [
      [member, notes, 200],
      [member, team, 404],
      [member, own, 404],
      [admin, notes, 404],
      [admin, team, 200],
      [admin, own, 200],
    ]
    for (const [session, collection, status] of expectations) {
      expect(
        (await call(session, 'GET', `/api/collections/${collection}/documents`)).statusCode,
      ).toBe(status)
    }
  })
})
