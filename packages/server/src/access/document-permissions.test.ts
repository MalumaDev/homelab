import { randomUUID } from 'node:crypto'
import { sql } from 'kysely'
import { describe, expect, test } from 'vitest'
import { team as setUp } from '../test/team.ts'

const editors = { kind: 'group', name: 'editors' }
const staff = { kind: 'group', name: 'staff' }
const inherits = { read: null, edit: null }

describe('a document’s own permissions (FR-A-08, FR-A-09, FR-A-12)', () => {
  test('AC-A-12-1 a member who may only read a document cannot change its permissions; one who edits can', async () => {
    const { as, call, open } = await setUp()
    const narrowed = { read: [editors], edit: null }
    const url = `/api/documents/${open}/permissions`
    expect((await call(as('sub-reader'), 'PUT', url, narrowed)).statusCode).toBe(403)
    expect((await call(as('sub-writer'), 'PUT', url, narrowed)).statusCode).toBe(204)
    expect((await call(as('sub-reader'), 'GET', `/api/documents/${open}`)).statusCode).toBe(404)
    expect((await call(as('sub-writer'), 'GET', url)).json()).toEqual(narrowed)
  })

  test('AC-A-09-1 a setting that gives more than the parent gives is refused', async () => {
    const { as, call, db, team, open, secret, memberId } = await setUp()
    // The collection lets staff only read: a document cannot let them edit.
    const widened = await call(as('sub-writer'), 'PUT', `/api/documents/${open}/permissions`, {
      read: null,
      edit: [staff],
    })
    expect(widened.statusCode).toBe(400)
    // "Secret" lets only editors read: a document under it cannot let staff read.
    const child = randomUUID()
    const at = new Date().toISOString()
    await db
      .insertInto('documents')
      .values({
        id: child,
        collection_id: team,
        parent_id: secret,
        title: 'Inside',
        created_by: await memberId('sub-writer'),
        created_at: at,
        updated_at: at,
      })
      .execute()
    const url = `/api/documents/${child}/permissions`
    expect(
      (await call(as('sub-writer'), 'PUT', url, { read: [staff], edit: null })).statusCode,
    ).toBe(400)
    expect(
      (await call(as('sub-writer'), 'PUT', url, { read: [editors], edit: [editors] })).statusCode,
    ).toBe(204)
  })

  test('FR-A-08 a document that sets nothing shows that it inherits', async () => {
    const { as, call, open, secret } = await setUp()
    expect(
      (await call(as('sub-writer'), 'GET', `/api/documents/${open}/permissions`)).json(),
    ).toEqual(inherits)
    expect(
      (await call(as('sub-writer'), 'GET', `/api/documents/${secret}/permissions`)).json(),
    ).toEqual({ read: [editors], edit: null })
  })

  test('FR-A-08 permissions name existing members only', async () => {
    const { as, call, open } = await setUp()
    const ghost = { kind: 'member', id: 'no-such-member' }
    expect(
      (
        await call(as('sub-admin'), 'PUT', `/api/documents/${open}/permissions`, {
          read: [ghost],
          edit: null,
        })
      ).statusCode,
    ).toBe(400)
  })

  test('AC-D-09-1 permissions whose audit entry cannot be written stay as they were', async () => {
    const { as, call, db, open } = await setUp()
    const before = await db.selectFrom('permissions').selectAll().orderBy('id').execute()
    await sql`drop table audit`.execute(db)
    const changed = await call(as('sub-writer'), 'PUT', `/api/documents/${open}/permissions`, {
      read: [editors],
      edit: null,
    })
    expect(changed.statusCode).toBe(500)
    expect(await db.selectFrom('permissions').selectAll().orderBy('id').execute()).toEqual(before)
  })
})

describe('authorisation for the document permission routes (NFR-015)', () => {
  test('reader, writer, collection administrator, administrator and a member with no role', async () => {
    const { as, call, open, secret } = await setUp()
    const roles = ['sub-reader', 'sub-writer', 'sub-coll-admin', 'sub-admin', 'sub-outsider']
    const expected = [
      [
        'list a narrowed document’s permissions',
        'GET',
        `/api/documents/${secret}/permissions`,
        undefined,
        [404, 200, 200, 200, 404],
      ],
      [
        'set a document’s permissions',
        'PUT',
        `/api/documents/${open}/permissions`,
        inherits,
        [403, 204, 204, 204, 404],
      ],
    ] as const
    for (const [what, method, url, body, statuses] of expected) {
      const got = []
      for (const role of roles) got.push((await call(as(role), method, url, body)).statusCode)
      expect({ what, got }).toEqual({ what, got: statuses })
    }
  })
})
