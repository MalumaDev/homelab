import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { team as setUp } from '../test/team.ts'

describe('nothing a member may not read reaches them (FR-A-11)', () => {
  test('AC-A-11-1 browsing: a document a member may not read is not in its collection’s list', async () => {
    const { as, call, team } = await setUp()
    const titles = async (account: string) => {
      const list = field(
        (await call(as(account), 'GET', `/api/collections/${team}/documents`)).json(),
        'documents',
      )
      return Array.isArray(list) ? list.map((item: unknown) => field(item, 'title')) : []
    }
    expect(await titles('sub-reader')).toEqual(['Open'])
    expect(await titles('sub-writer')).toEqual(['Open', 'Secret'])
    expect(await titles('sub-coll-admin')).toEqual(['Open', 'Secret'])
    expect(await titles('sub-admin')).toEqual(['Open', 'Secret'])
  })

  test('AC-A-11-1 browsing: a collection a member has no role in is not in their list', async () => {
    const { as, call } = await setUp()
    const names = async (account: string) =>
      JSON.stringify((await call(as(account), 'GET', '/api/collections')).json())
    expect(await names('sub-reader')).toContain('Team')
    expect(await names('sub-outsider')).not.toContain('Team')
  })

  test('AC-A-11-2 the API: a document a member may not read answers as if it did not exist', async () => {
    const { as, call, secret } = await setUp()
    const reader = await call(as('sub-reader'), 'GET', `/api/documents/${secret}`)
    expect(reader.statusCode).toBe(404)
    expect(JSON.stringify(reader.json())).not.toContain('Secret')
    expect((await call(as('sub-writer'), 'GET', `/api/documents/${secret}`)).statusCode).toBe(200)
  })
})

describe('authorisation for every route and role (NFR-015)', () => {
  test('reader, writer, collection administrator, administrator and a member with no role, on each route', async () => {
    const { as, call, team, open, secret } = await setUp()
    const roles = [
      'sub-reader',
      'sub-writer',
      'sub-coll-admin',
      'sub-admin',
      'sub-outsider',
    ] as const
    const expected: readonly (readonly [
      string,
      'GET' | 'POST' | 'PUT' | 'DELETE',
      string,
      object | undefined,
      readonly number[],
    ])[] = [
      [
        'list documents',
        'GET',
        `/api/collections/${team}/documents`,
        undefined,
        [200, 200, 200, 200, 404],
      ],
      ['read a document', 'GET', `/api/documents/${open}`, undefined, [200, 200, 200, 200, 404]],
      ['search', 'GET', '/api/search?words=secret', undefined, [200, 200, 200, 200, 200]],
      [
        'read a narrowed document',
        'GET',
        `/api/documents/${secret}`,
        undefined,
        [404, 200, 200, 200, 404],
      ],
      [
        'create at the top level',
        'POST',
        `/api/collections/${team}/documents`,
        { title: 'New' },
        [403, 201, 201, 201, 404],
      ],
      [
        'comment as an agent would',
        'POST',
        `/api/agent/documents/${open}/comments`,
        { text: 'A note.' },
        [201, 201, 201, 201, 404],
      ],
      [
        'comment on a narrowed document as an agent would',
        'POST',
        `/api/agent/documents/${secret}/comments`,
        { text: 'A note.' },
        [404, 201, 201, 201, 404],
      ],
      // In turn: the writer's lock holds against the others (FR-C-16).
      [
        'lock a document',
        'PUT',
        `/api/documents/${open}/lock`,
        { minutes: 15 },
        [403, 200, 409, 409, 404],
      ],
      // In turn: the reader may not end it, its editor does, then there is none.
      ['end a lock', 'DELETE', `/api/documents/${open}/lock`, undefined, [403, 204, 204, 204, 404]],
    ]
    for (const [what, method, url, body, statuses] of expected) {
      const got = []
      for (const role of roles) got.push((await call(as(role), method, url, body)).statusCode)
      expect({ what, got }).toEqual({ what, got: statuses })
    }
  })
})
