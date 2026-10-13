import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { team } from '../test/team.ts'

const described = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'How we work' }] },
    {
      type: 'bulletList',
      content: [
        {
          type: 'listItem',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Write it down' }] }],
        },
      ],
    },
  ],
}

// A collection's description (FR-B-19): the editor's content, shown to its readers, written by its
// administrators.
describe('collection descriptions', () => {
  test('AC-B-19-1 none at first; written by an administrator, read formatted by every reader, refused to a writer', async () => {
    const { as, call, team: collection } = await team()
    const url = `/api/collections/${collection}/description`
    const read = async (account: string) =>
      field((await call(as(account), 'GET', url)).json(), 'content')
    expect(await read('sub-reader')).toBeNull()
    const statuses: Record<string, number> = {
      '': 401,
      'sub-outsider': 404,
      'sub-reader': 403,
      'sub-writer': 403,
      'sub-coll-admin': 204,
      'sub-admin': 204,
    }
    for (const [account, status] of Object.entries(statuses)) {
      const answer = await call(account === '' ? '' : as(account), 'PUT', url, {
        content: described,
      })
      expect([account, answer.statusCode]).toEqual([account, status])
    }
    expect(await read('sub-reader')).toMatchObject(described)
    expect((await call('', 'GET', url)).statusCode).toBe(401)
    expect((await call(as('sub-outsider'), 'GET', url)).statusCode).toBe(404)
  })

  test('an empty description is none, and what is not the editor’s is refused', async () => {
    const { as, call, db, team: collection } = await team()
    const url = `/api/collections/${collection}/description`
    await call(as('sub-coll-admin'), 'PUT', url, { content: described })
    expect(
      (
        await call(as('sub-coll-admin'), 'PUT', url, {
          content: { type: 'doc', content: [{ type: 'paragraph' }] },
        })
      ).statusCode,
    ).toBe(204)
    expect(field((await call(as('sub-reader'), 'GET', url)).json(), 'content')).toBeNull()
    expect(
      (
        await call(as('sub-coll-admin'), 'PUT', url, {
          content: { type: 'doc', content: [{ type: 'script', text: 'alert(1)' }] },
        })
      ).statusCode,
    ).toBe(400)
    const audit = await db
      .selectFrom('audit')
      .select('action')
      .where('action', '=', 'collection.describe')
      .execute()
    expect(audit).toHaveLength(2)
  })
})
