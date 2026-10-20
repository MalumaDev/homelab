import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { idOf, team } from '../test/team.ts'

const titles = (list: unknown): string[] =>
  Array.isArray(list) ? list.map((each: unknown) => String(field(each, 'title'))) : []

const setUp = async () => {
  const context = await team()
  const { as, call } = context
  const home = async (account: string) => {
    const answer: unknown = (await call(as(account), 'GET', '/api/home')).json()
    return {
      pinned: titles(field(answer, 'pinned')),
      recent: titles(field(answer, 'recent')),
      created: titles(field(answer, 'created')),
    }
  }
  const create = async (title: string) =>
    idOf(
      await call(as('sub-writer'), 'POST', `/api/collections/${context.team}/documents`, {
        title,
      }),
    )
  return { ...context, home, create }
}

// A member's home (FR-E-12, FR-E-13): their pins, the documents they viewed most recently and those they created,
// each only while they may read it.
describe('the home', () => {
  test('AC-E-12-1 a member’s pins are theirs alone; unpinned, gone', async () => {
    const { as, call, open, home } = await setUp()
    expect((await call(as('sub-reader'), 'PUT', `/api/documents/${open}/pin`)).statusCode).toBe(204)
    expect((await home('sub-reader')).pinned).toEqual(['Open'])
    expect((await home('sub-writer')).pinned).toEqual([])
    expect(
      field((await call(as('sub-reader'), 'GET', `/api/documents/${open}/pin`)).json(), 'pinned'),
    ).toBe(true)
    expect((await call(as('sub-reader'), 'DELETE', `/api/documents/${open}/pin`)).statusCode).toBe(
      204,
    )
    expect((await home('sub-reader')).pinned).toEqual([])
  })

  test('AC-E-13-1 31 documents viewed, one no longer readable: the 30 most recent others, newest first', async () => {
    const { as, call, create, home, grant } = await setUp()
    const made: string[] = []
    for (let n = 1; n <= 31; n += 1) made.push(await create(`Doc ${n}`))
    for (const id of made) await call(as('sub-reader'), 'GET', `/api/documents/${id}`)
    // The newest one viewed is narrowed to editors: the reader loses it.
    await grant(made[30] ?? '', 'read', 'group', 'editors')
    const { recent } = await home('sub-reader')
    expect(recent).toHaveLength(30)
    expect(recent[0]).toBe('Doc 30')
    expect(recent[29]).toBe('Doc 1')
    expect(recent).not.toContain('Doc 31')
  }, 60_000)

  test('AC-E-13-1 a document viewed again moves to the top, once', async () => {
    const { as, call, open, secret, home } = await setUp()
    await call(as('sub-writer'), 'GET', `/api/documents/${open}`)
    await call(as('sub-writer'), 'GET', `/api/documents/${secret}`)
    await call(as('sub-writer'), 'GET', `/api/documents/${open}`)
    expect((await home('sub-writer')).recent).toEqual(['Open', 'Secret'])
  })

  test('AC-E-13-1 the documents a member created, newest first, readable only; trashed ones left out', async () => {
    const { as, call, create, home } = await setUp()
    await create('First')
    const second = await create('Second')
    await create('Third')
    await call(as('sub-writer'), 'PUT', `/api/documents/${second}/status`, { status: 'trashed' })
    expect((await home('sub-writer')).created).toEqual(['Third', 'First'])
    expect((await home('sub-reader')).created).toEqual([])
  })

  test('every role on each route; no session, nothing (NFR-015)', async () => {
    const { as, call, open, secret } = await setUp()
    const roles = ['sub-reader', 'sub-writer', 'sub-coll-admin', 'sub-admin', 'sub-outsider']
    const expected = [
      ['home', 'GET', '/api/home', [200, 200, 200, 200, 200]],
      ['pin', 'PUT', `/api/documents/${open}/pin`, [204, 204, 204, 204, 404]],
      ['pin narrowed', 'PUT', `/api/documents/${secret}/pin`, [404, 204, 204, 204, 404]],
      ['pinned?', 'GET', `/api/documents/${secret}/pin`, [404, 200, 200, 200, 404]],
      ['unpin', 'DELETE', `/api/documents/${secret}/pin`, [404, 204, 204, 204, 404]],
    ] as const
    for (const [what, method, url, statuses] of expected) {
      const got = []
      for (const role of roles) got.push((await call(as(role), method, url)).statusCode)
      expect({ what, got }).toEqual({ what, got: statuses })
    }
    expect((await call('', 'GET', '/api/home')).statusCode).toBe(401)
  })
})
