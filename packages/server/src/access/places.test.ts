import { randomUUID } from 'node:crypto'
import { describe, expect, test } from 'vitest'
import { database } from '../test/app.ts'
import { placeOf } from './places.ts'
import { rightsAt } from './rights.ts'

const setUp = async () => {
  const db = await database()
  const now = new Date().toISOString()
  await db
    .insertInto('members')
    .values({
      id: 'm-ada',
      subject: 'sub-ada',
      display_name: 'Ada',
      email: null,
      last_sign_in_at: now,
      created_at: now,
    })
    .execute()
  await db
    .insertInto('collections')
    .values({
      id: 'c1',
      name: 'Handbook',
      kind: 'shared',
      storage: 'database',
      owner_id: null,
      created_at: now,
    })
    .execute()
  const doc = async (id: string, parent: string | null) =>
    db
      .insertInto('documents')
      .values({
        id,
        collection_id: 'c1',
        parent_id: parent,
        title: id,
        created_by: 'm-ada',
        created_at: now,
        updated_at: now,
      })
      .execute()
  await doc('folder', null)
  await doc('child', 'folder')
  await doc('grandchild', 'child')
  const grant = async (
    document: string | null,
    right: string,
    kind: string,
    subject: string | null,
  ) =>
    db
      .insertInto('permissions')
      .values({
        id: randomUUID(),
        collection_id: 'c1',
        document_id: document,
        right,
        subject_kind: kind,
        subject,
      })
      .execute()
  await grant(null, 'read', 'everyone', null)
  await grant('folder', 'read', 'group', 'editors')
  await grant('grandchild', 'read', 'member', 'm-ada')
  return db
}

describe('loading a place from the database', () => {
  test('a document comes with its collection and every ancestor, top first, each with its own grants', async () => {
    const db = await setUp()
    const place = await placeOf(db, 'grandchild')
    expect(place?.collection).toEqual({
      id: 'c1',
      kind: 'shared',
      ownerId: null,
      archived: false,
      grants: [{ right: 'read', subject: { kind: 'everyone' } }],
    })
    expect(place?.documents).toEqual([
      { grants: [{ right: 'read', subject: { kind: 'group', name: 'editors' } }] },
      { grants: [] },
      { grants: [{ right: 'read', subject: { kind: 'member', id: 'm-ada' } }] },
    ])
  })

  test('AC-A-09-2 loaded from the database: named on a document but not on its folder, Ada may not read it', async () => {
    const db = await setUp()
    const place = await placeOf(db, 'grandchild')
    expect(
      place && rightsAt({ id: 'm-ada', groups: ['support'], isAdmin: false }, place).read,
    ).toBe(false)
  })

  test('a document that does not exist has no place', async () => {
    const db = await setUp()
    expect(await placeOf(db, 'nowhere')).toBeUndefined()
  })

  test('the database refuses an administrator role on a document', async () => {
    const db = await setUp()
    await expect(
      db
        .insertInto('permissions')
        .values({
          id: 'x',
          collection_id: 'c1',
          document_id: 'child',
          right: 'admin',
          subject_kind: 'everyone',
          subject: null,
        })
        .execute(),
    ).rejects.toThrow(/CHECK constraint/)
  })
})
