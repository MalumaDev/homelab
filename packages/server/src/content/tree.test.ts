import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { idOf, team } from '../test/team.ts'

// Team's "Open" holds "Child"; "Locked" lets only the collection administrator edit; "Target" is empty.
const setUp = async () => {
  const context = await team()
  const { as, call, memberId, team: collection, open } = context
  const writer = as('sub-writer')
  const child = idOf(
    await call(writer, 'POST', `/api/documents/${open}/documents`, { title: 'Child' }),
  )
  const top = async (title: string) =>
    idOf(await call(writer, 'POST', `/api/collections/${collection}/documents`, { title }))
  const locked = await top('Locked')
  await call(as('sub-coll-admin'), 'PUT', `/api/documents/${locked}/permissions`, {
    read: null,
    edit: [{ kind: 'member', id: await memberId('sub-coll-admin') }],
  })
  const target = await top('Target')
  const titlesUnder = async (account: string, parent: string) => {
    const list = field(
      (await call(as(account), 'GET', `/api/documents/${parent}/documents`)).json(),
      'documents',
    )
    return Array.isArray(list) ? list.map((item: unknown) => field(item, 'title')) : []
  }
  const place = async (account: string, id: string, parentId: string | null, index: number) =>
    call(as(account), 'PUT', `/api/documents/${id}/place`, { parentId, index })
  return { ...context, writer, child, locked, target, titlesUnder, place }
}

describe('the tree (FR-B-03 to FR-B-06, FR-B-15, FR-B-18)', () => {
  test('AC-B-03-1 a document created under another is its child, and the parent still opens', async () => {
    const { as, call, open, titlesUnder } = await setUp()
    expect(await titlesUnder('sub-reader', open)).toEqual(['Child'])
    expect((await call(as('sub-reader'), 'GET', `/api/documents/${open}`)).statusCode).toBe(200)
  })

  test('AC-B-04-1 creating under a document one may only read is refused', async () => {
    const { as, call, open, locked } = await setUp()
    const under = async (account: string, parent: string) =>
      (await call(as(account), 'POST', `/api/documents/${parent}/documents`, { title: 'New' }))
        .statusCode
    expect(await under('sub-writer', locked)).toBe(403)
    expect(await under('sub-reader', open)).toBe(403)
  })

  test('AC-B-05-1 a folder moves with its children, and never into its own child', async () => {
    const { open, child, target, titlesUnder, place } = await setUp()
    expect((await place('sub-writer', open, target, 0)).statusCode).toBe(204)
    expect(await titlesUnder('sub-writer', target)).toEqual(['Open'])
    expect(await titlesUnder('sub-writer', open)).toEqual(['Child'])
    expect((await place('sub-writer', open, child, 0)).statusCode).toBe(400)
    expect((await place('sub-writer', open, open, 0)).statusCode).toBe(400)
  })

  test('AC-B-05-2 moving into a document one may only read is refused', async () => {
    const { open, locked, place } = await setUp()
    expect((await place('sub-writer', open, locked, 0)).statusCode).toBe(403)
  })

  test('FR-B-05 a document does not move into a personal collection', async () => {
    const { as, call, open, place } = await setUp()
    const other = idOf(
      await call(as('sub-writer'), 'POST', '/api/collections', { name: 'Mine', kind: 'personal' }),
    )
    const elsewhere = idOf(
      await call(as('sub-writer'), 'POST', `/api/collections/${other}/documents`, { title: 'E' }),
    )
    expect((await place('sub-writer', open, elsewhere, 0)).statusCode).toBe(400)
  })

  test('AC-B-05-3 a document moves with its children into another shared collection where one edits, and nowhere else', async () => {
    const { as, call, open, child, place } = await setUp()
    const shared = async (name: string, roles: readonly object[]) => {
      const id = idOf(
        await call(as('sub-admin'), 'POST', '/api/collections', { name, kind: 'shared' }),
      )
      await call(as('sub-admin'), 'PUT', `/api/collections/${id}/roles`, { roles })
      return id
    }
    const editorsEdit = { right: 'edit', subject: { kind: 'group', name: 'editors' } }
    const staffRead = { right: 'read', subject: { kind: 'group', name: 'staff' } }
    const other = await shared('Other', [editorsEdit])
    const readOnly = await shared('Read only', [staffRead])
    const personal = idOf(
      await call(as('sub-writer'), 'POST', '/api/collections', { name: 'Mine', kind: 'personal' }),
    )
    const into = async (collectionId: string) =>
      call(as('sub-writer'), 'PUT', `/api/documents/${open}/place`, {
        parentId: null,
        index: 0,
        collectionId,
      })
    expect((await into(personal)).statusCode).toBe(400)
    expect((await into(readOnly)).statusCode).toBe(403)
    expect((await call(as('sub-reader'), 'GET', `/api/documents/${open}`)).statusCode).toBe(200)
    expect((await into(other)).statusCode).toBe(204)
    const moved: unknown = (await call(as('sub-writer'), 'GET', `/api/documents/${child}`)).json()
    expect(field(moved, 'collectionId')).toBe(other)
    expect((await call(as('sub-reader'), 'GET', `/api/documents/${open}`)).statusCode).toBe(404)
    expect((await call(as('sub-reader'), 'GET', `/api/documents/${child}`)).statusCode).toBe(404)
    expect(place).toBeDefined()
  })

  test('AC-B-06-1 an order set by an editor is the order every member sees', async () => {
    const { call, writer, target, titlesUnder, place } = await setUp()
    const made = []
    for (const title of ['A', 'B', 'C']) {
      made.push(idOf(await call(writer, 'POST', `/api/documents/${target}/documents`, { title })))
    }
    expect(await titlesUnder('sub-reader', target)).toEqual(['A', 'B', 'C'])
    expect((await place('sub-writer', made[2] ?? '', target, 0)).statusCode).toBe(204)
    expect(await titlesUnder('sub-reader', target)).toEqual(['C', 'A', 'B'])
  })

  test('AC-B-23-2 a document dropped between its siblings keeps that place for everyone; onto a place one may only read, refused', async () => {
    const { call, writer, open, locked, target, titlesUnder, place } = await setUp()
    const made = []
    for (const title of ['A', 'B']) {
      made.push(idOf(await call(writer, 'POST', `/api/documents/${target}/documents`, { title })))
    }
    expect((await place('sub-writer', made[1] ?? '', target, 0)).statusCode).toBe(204)
    expect(await titlesUnder('sub-reader', target)).toEqual(['B', 'A'])
    expect((await place('sub-writer', open, locked, 0)).statusCode).toBe(403)
  })

  test('FR-B-06 two members ordering at once leave every child exactly once', async () => {
    const { db, call, writer, target, titlesUnder, place } = await setUp()
    const made = []
    for (const title of ['A', 'B', 'C', 'D']) {
      made.push(idOf(await call(writer, 'POST', `/api/documents/${target}/documents`, { title })))
    }
    const results = await Promise.all([
      place('sub-writer', made[0] ?? '', target, 3),
      place('sub-coll-admin', made[3] ?? '', target, 0),
      place('sub-writer', made[1] ?? '', target, 2),
    ])
    expect(results.map((result) => result.statusCode)).toEqual([204, 204, 204])
    expect(
      (await titlesUnder('sub-reader', target)).map(String).toSorted((a, b) => a.localeCompare(b)),
    ).toEqual(['A', 'B', 'C', 'D'])
    const positions = await db
      .selectFrom('documents')
      .select('position')
      .where('parent_id', '=', target)
      .orderBy('position')
      .execute()
    expect(positions.map((row) => row.position)).toEqual([0, 1, 2, 3])
  })

  test('AC-B-15-1 a link to a document still opens it after a rename and a move', async () => {
    const { as, call, open, target, place } = await setUp()
    const renamed = await call(as('sub-writer'), 'PUT', `/api/documents/${open}/title`, {
      title: 'Renamed',
    })
    expect(renamed.statusCode).toBe(204)
    await place('sub-writer', open, target, 0)
    const opened = await call(as('sub-reader'), 'GET', `/api/documents/${open}`)
    expect(opened.statusCode).toBe(200)
    expect(opened.json()).toMatchObject({ id: open, title: 'Renamed' })
  })

  test('AC-B-18-1 a title of 101 characters is refused with the limit stated; one of 100 is kept', async () => {
    const { call, writer, open, team: collection } = await setUp()
    const long = await call(writer, 'POST', `/api/collections/${collection}/documents`, {
      title: 'x'.repeat(101),
    })
    expect(long.statusCode).toBe(400)
    expect(long.json()).toMatchObject({
      violations: [{ path: 'body/title', code: 'too_big', limit: 100 }],
    })
    const renamed = await call(writer, 'PUT', `/api/documents/${open}/title`, {
      title: 'x'.repeat(101),
    })
    expect(renamed.statusCode).toBe(400)
    const kept = await call(writer, 'POST', `/api/documents/${open}/documents`, {
      title: ` ${'y'.repeat(100)} `,
    })
    expect(kept.statusCode).toBe(201)
    expect(kept.json()).toMatchObject({ title: 'y'.repeat(100) })
  })
})

describe('authorisation for the tree routes (NFR-015)', () => {
  test('reader, writer, collection administrator, administrator and a member with no role', async () => {
    const { as, call, open } = await setUp()
    const roles = ['sub-reader', 'sub-writer', 'sub-coll-admin', 'sub-admin', 'sub-outsider']
    const expected = [
      [
        'list children',
        'GET',
        `/api/documents/${open}/documents`,
        undefined,
        [200, 200, 200, 200, 404],
      ],
      [
        'create a child',
        'POST',
        `/api/documents/${open}/documents`,
        { title: 'New' },
        [403, 201, 201, 201, 404],
      ],
      [
        'rename',
        'PUT',
        `/api/documents/${open}/title`,
        { title: 'Open' },
        [403, 204, 204, 204, 404],
      ],
      [
        'move to the top',
        'PUT',
        `/api/documents/${open}/place`,
        { parentId: null, index: 0 },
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
