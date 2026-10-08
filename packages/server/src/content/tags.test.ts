import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { team } from '../test/team.ts'

const items = (value: unknown): unknown[] =>
  Array.isArray(value) ? value.map((each: unknown) => each) : []

const setUp = async () => {
  const context = await team()
  const { as, call } = context
  const tag = async (account: string, id: string, tags: readonly string[]) =>
    call(as(account), 'PUT', `/api/documents/${id}/tags`, { tags })
  const tagsOf = async (account: string, id: string) =>
    field((await call(as(account), 'GET', `/api/documents/${id}`)).json(), 'tags')
  const inUse = async (account: string) => {
    const list = field((await call(as(account), 'GET', '/api/tags')).json(), 'tags')
    return items(list)
  }
  const colour = async (account: string, name: string, hue: string) =>
    call(as(account), 'PUT', `/api/tags/${encodeURIComponent(name)}`, { hue })
  return { ...context, tag, tagsOf, inUse, colour }
}

const hues = ['gray', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple']

// Tags on documents, each in one colour (FR-B-10).
describe('tags', () => {
  test('an editor tags a document; tags are kept trimmed and in lower case, each once', async () => {
    const { open, tag, tagsOf } = await setUp()
    expect(
      (await tag('sub-writer', open, ['Onboarding', ' runbook ', 'onboarding'])).statusCode,
    ).toBe(204)
    const names = items(await tagsOf('sub-reader', open)).map((each) => field(each, 'name'))
    expect(names).toEqual(['onboarding', 'runbook'])
  })

  test('AC-B-10-1 a member lists the tags of the documents they may read, not those only on another', async () => {
    const { open, secret, tag, inUse } = await setUp()
    await tag('sub-writer', open, ['shared'])
    await tag('sub-writer', secret, ['shared', 'hidden'])
    const names = async (account: string) =>
      (await inUse(account)).map((each) => field(each, 'name'))
    expect(await names('sub-reader')).toEqual(['shared'])
    expect(await names('sub-writer')).toEqual(['hidden', 'shared'])
  })

  test('AC-B-10-2 a new tag has a colour no one chose; one an editor colours green is green everywhere', async () => {
    const { open, secret, tag, tagsOf, inUse, colour } = await setUp()
    await tag('sub-writer', open, ['incident'])
    await tag('sub-writer', secret, ['incident'])
    const hueOn = async (account: string, id: string) =>
      field(items(await tagsOf(account, id))[0], 'hue')
    expect(hues).toContain(await hueOn('sub-reader', open))
    expect((await colour('sub-writer', 'incident', 'green')).statusCode).toBe(204)
    expect(await hueOn('sub-reader', open)).toBe('green')
    expect(await hueOn('sub-writer', secret)).toBe('green')
    expect(field((await inUse('sub-reader'))[0], 'hue')).toBe('green')
  })

  test('a reader cannot tag nor colour; a member who cannot read the document is told it does not exist', async () => {
    const { open, tag, colour } = await setUp()
    await tag('sub-writer', open, ['ops'])
    expect((await tag('sub-reader', open, ['mine'])).statusCode).toBe(403)
    expect((await tag('sub-outsider', open, ['mine'])).statusCode).toBe(404)
    expect((await colour('sub-reader', 'ops', 'red')).statusCode).toBe(403)
    expect((await colour('sub-writer', 'nobody-uses-it', 'red')).statusCode).toBe(404)
  })

  test('a tag is short, a document holds a few, and a colour is one of the eight', async () => {
    const { open, tag, colour } = await setUp()
    expect((await tag('sub-writer', open, ['x'.repeat(41)])).statusCode).toBe(400)
    expect((await tag('sub-writer', open, ['   '])).statusCode).toBe(400)
    expect(
      (
        await tag(
          'sub-writer',
          open,
          Array.from({ length: 21 }, (_none, n) => `t${String(n)}`),
        )
      ).statusCode,
    ).toBe(400)
    await tag('sub-writer', open, ['ops'])
    expect((await colour('sub-writer', 'ops', 'pink')).statusCode).toBe(400)
  })

  test('tagging and colouring are audited', async () => {
    const { db, open, tag, colour } = await setUp()
    await tag('sub-writer', open, ['ops'])
    await colour('sub-writer', 'ops', 'teal')
    const actions = await db
      .selectFrom('audit')
      .select(['action', 'target_kind'])
      .where('action', 'like', 'tag%')
      .execute()
    expect(actions).toEqual([
      { action: 'tags.set', target_kind: 'document' },
      { action: 'tag.colour', target_kind: 'tag' },
    ])
  })

  test('the routes answer each role as the rule says (NFR-015)', async () => {
    const { as, call, open } = await setUp()
    const expected: Record<string, readonly [number, number]> = {
      '': [401, 401],
      'sub-outsider': [404, 200],
      'sub-reader': [403, 200],
      'sub-writer': [204, 200],
      'sub-coll-admin': [204, 200],
      'sub-admin': [204, 200],
    }
    for (const [account, [set, list]] of Object.entries(expected)) {
      const session = account === '' ? '' : as(account)
      expect([
        (await call(session, 'PUT', `/api/documents/${open}/tags`, { tags: ['ops'] })).statusCode,
        (await call(session, 'GET', '/api/tags')).statusCode,
      ]).toEqual([set, list])
    }
  })
})
