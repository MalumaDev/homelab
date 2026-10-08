import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { idOf, team } from '../test/team.ts'

const rocket = { kind: 'symbol', name: 'rocket', hue: 'blue' }

const setUp = async () => {
  const context = await team()
  const { as, call } = context
  const setDocument = async (account: string, id: string, icon: object | null) =>
    call(as(account), 'PUT', `/api/documents/${id}/icon`, { icon })
  const setCollection = async (account: string, id: string, icon: object | null) =>
    call(as(account), 'PUT', `/api/collections/${id}/icon`, { icon })
  const listed = async (account: string, collection: string, title: string) => {
    const list = field(
      (await call(as(account), 'GET', `/api/collections/${collection}/documents`)).json(),
      'documents',
    )
    const found: unknown = Array.isArray(list)
      ? list.find((each: unknown) => field(each, 'title') === title)
      : undefined
    return field(found, 'icon')
  }
  const collectionIcon = async (account: string, id: string) => {
    const list = field((await call(as(account), 'GET', '/api/collections')).json(), 'collections')
    const found: unknown = Array.isArray(list)
      ? list.find((each: unknown) => field(each, 'id') === id)
      : undefined
    return field(found, 'icon')
  }
  return { ...context, setDocument, setCollection, listed, collectionIcon }
}

// Icons on documents and collections (FR-B-20).
describe('icons', () => {
  test('AC-B-20-1 a blue rocket an editor sets shows for every reader, who is offered no way to change it', async () => {
    const { as, call, team: collection, open, setDocument, listed } = await setUp()
    expect((await setDocument('sub-writer', open, rocket)).statusCode).toBe(204)
    expect(await listed('sub-reader', collection, 'Open')).toEqual(rocket)
    expect(
      field((await call(as('sub-reader'), 'GET', `/api/documents/${open}`)).json(), 'icon'),
    ).toEqual(rocket)
    expect((await setDocument('sub-reader', open, null)).statusCode).toBe(403)
  })

  test('a document without an icon says none, and one cleared goes back to none', async () => {
    const { team: collection, open, setDocument, listed } = await setUp()
    expect(await listed('sub-reader', collection, 'Open')).toBeNull()
    await setDocument('sub-writer', open, rocket)
    await setDocument('sub-writer', open, null)
    expect(await listed('sub-reader', collection, 'Open')).toBeNull()
  })

  test('a collection’s icon is set by its administrators, or a personal collection’s owner', async () => {
    const { as, call, team: collection, setCollection, collectionIcon } = await setUp()
    const book = { kind: 'symbol', name: 'book-open', hue: null }
    expect((await setCollection('sub-writer', collection, book)).statusCode).toBe(403)
    expect((await setCollection('sub-coll-admin', collection, book)).statusCode).toBe(204)
    expect(await collectionIcon('sub-reader', collection)).toEqual(book)
    const mine = idOf(
      await call(as('sub-reader'), 'POST', '/api/collections', { name: 'Mine', kind: 'personal' }),
    )
    expect((await setCollection('sub-reader', mine, book)).statusCode).toBe(204)
    expect((await setCollection('sub-outsider', collection, book)).statusCode).toBe(404)
  })

  test('an icon names a product icon and one of the eight hues; emoji wait for the administrator’s setting', async () => {
    const { open, setDocument } = await setUp()
    expect(
      (await setDocument('sub-writer', open, { kind: 'symbol', name: '../etc', hue: null }))
        .statusCode,
    ).toBe(400)
    expect(
      (await setDocument('sub-writer', open, { kind: 'symbol', name: 'rocket', hue: 'pink' }))
        .statusCode,
    ).toBe(400)
    expect((await setDocument('sub-writer', open, { kind: 'emoji', emoji: '🚀' })).statusCode).toBe(
      400,
    )
  })

  test('setting an icon is audited', async () => {
    const { db, team: collection, open, setDocument, setCollection } = await setUp()
    await setDocument('sub-writer', open, rocket)
    await setCollection('sub-coll-admin', collection, rocket)
    const actions = await db
      .selectFrom('audit')
      .select(['action', 'target_kind'])
      .where('action', '=', 'icon.set')
      .execute()
    expect(actions).toEqual([
      { action: 'icon.set', target_kind: 'document' },
      { action: 'icon.set', target_kind: 'collection' },
    ])
  })

  test('the routes answer each role as the rule says (NFR-015)', async () => {
    const { as, call, team: collection, open } = await setUp()
    const expected: Record<string, readonly [number, number]> = {
      '': [401, 401],
      'sub-outsider': [404, 404],
      'sub-reader': [403, 403],
      'sub-writer': [204, 403],
      'sub-coll-admin': [204, 204],
      'sub-admin': [204, 204],
    }
    for (const [account, [onDocument, onCollection]] of Object.entries(expected)) {
      const session = account === '' ? '' : as(account)
      expect([
        (await call(session, 'PUT', `/api/documents/${open}/icon`, { icon: rocket })).statusCode,
        (await call(session, 'PUT', `/api/collections/${collection}/icon`, { icon: rocket }))
          .statusCode,
      ]).toEqual([onDocument, onCollection])
    }
  })
})
