import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { idOf, team } from '../test/team.ts'

const titles = (response: { readonly json: () => unknown }): unknown[] => {
  const list = field(response.json(), 'documents')
  return (Array.isArray(list) ? list : []).map((each: unknown) => field(each, 'title'))
}

// "Team" with "Open" and "Secret" (only editors read it); a folder "Guide" with "Setup" under it.
const setUp = async () => {
  const context = await team()
  const { as, call, team: collection } = context
  const writer = as('sub-writer')
  const guide = idOf(
    await call(writer, 'POST', `/api/collections/${collection}/documents`, { title: 'Guide' }),
  )
  const setup = idOf(
    await call(writer, 'POST', `/api/documents/${guide}/documents`, { title: 'Setup' }),
  )
  const top = async (account: string) =>
    titles(await call(as(account), 'GET', `/api/collections/${collection}/documents`))
  const status = async (account: string, id: string, to: string) =>
    call(as(account), 'PUT', `/api/documents/${id}/status`, { status: to })
  const listed = async (account: string, which: string) =>
    titles(await call(as(account), 'GET', `/api/documents?status=${which}`))
  return { ...context, guide, setup, top, status, listed }
}

// A document's lifecycle: active, archived, in the trash, deleted (FR-B-07 to FR-B-09).
describe('archive, trash and delete', () => {
  test('AC-B-07-1 a trashed document leaves the tree and is in the trash; restored, it is back where it was', async () => {
    const { top, status, listed, guide } = await setUp()
    expect(await top('sub-reader')).toEqual(['Open', 'Guide'])
    expect((await status('sub-writer', guide, 'trashed')).statusCode).toBe(204)
    expect(await top('sub-reader')).toEqual(['Open'])
    expect(await listed('sub-reader', 'trashed')).toEqual(['Guide'])
    expect((await status('sub-writer', guide, 'active')).statusCode).toBe(204)
    expect(await top('sub-reader')).toEqual(['Open', 'Guide'])
    expect(await listed('sub-reader', 'trashed')).toEqual([])
  })

  test('AC-B-07-2 an archived document is in the archive list of those who may read it, and no one else', async () => {
    const { top, status, listed, secret } = await setUp()
    await status('sub-writer', secret, 'archived')
    expect(await listed('sub-writer', 'archived')).toEqual(['Secret'])
    expect(await listed('sub-reader', 'archived')).toEqual([])
    expect(await top('sub-writer')).not.toContain('Secret')
  })

  test('AC-B-09-1 a trashed folder takes its children out of the tree, and brings them back when restored', async () => {
    const { as, call, status, guide, setup } = await setUp()
    const children = async () =>
      titles(await call(as('sub-reader'), 'GET', `/api/documents/${guide}/documents`))
    expect(await children()).toEqual(['Setup'])
    await status('sub-writer', guide, 'trashed')
    const shown = await call(as('sub-reader'), 'GET', `/api/documents/${setup}`)
    expect(field(shown.json(), 'status')).toBe('trashed')
    // Moved there with the document above it, not on its own (the screen offers restoring that one).
    expect(field(shown.json(), 'ownStatus')).toBe('active')
    await status('sub-writer', guide, 'active')
    expect(await children()).toEqual(['Setup'])
    expect(
      field((await call(as('sub-reader'), 'GET', `/api/documents/${setup}`)).json(), 'status'),
    ).toBe('active')
  })

  test('AC-B-08-2 a document not in the trash cannot be deleted', async () => {
    const { as, call, open } = await setUp()
    expect((await call(as('sub-writer'), 'DELETE', `/api/documents/${open}`)).statusCode).toBe(409)
  })

  test('AC-B-08-1 deleted from the trash, a document, its children and its link can no longer be opened', async () => {
    const { as, call, status, guide, setup } = await setUp()
    const token = String(
      field(
        (await call(as('sub-writer'), 'POST', `/api/documents/${guide}/share`)).json(),
        'token',
      ),
    )
    await status('sub-writer', guide, 'trashed')
    expect((await call(as('sub-writer'), 'DELETE', `/api/documents/${guide}`)).statusCode).toBe(204)
    expect((await call(as('sub-writer'), 'GET', `/api/documents/${guide}`)).statusCode).toBe(404)
    expect((await call(as('sub-writer'), 'GET', `/api/documents/${setup}`)).statusCode).toBe(404)
    expect(field((await call('', 'GET', `/api/public/shares/${token}`)).json(), 'code')).toBe(
      'share_gone',
    )
  })

  test('a document in the trash is not shown by its link until restored', async () => {
    const { as, call, status, open } = await setUp()
    const token = String(
      field((await call(as('sub-writer'), 'POST', `/api/documents/${open}/share`)).json(), 'token'),
    )
    await status('sub-writer', open, 'trashed')
    expect((await call('', 'GET', `/api/public/shares/${token}`)).statusCode).toBe(404)
    await status('sub-writer', open, 'active')
    expect((await call('', 'GET', `/api/public/shares/${token}`)).statusCode).toBe(200)
  })

  test('a reader cannot archive, trash, restore or delete; a member who cannot read is told it does not exist', async () => {
    const { as, call, status, open } = await setUp()
    expect((await status('sub-reader', open, 'archived')).statusCode).toBe(403)
    expect((await status('sub-outsider', open, 'trashed')).statusCode).toBe(404)
    await status('sub-writer', open, 'trashed')
    expect((await status('sub-reader', open, 'active')).statusCode).toBe(403)
    expect((await call(as('sub-reader'), 'DELETE', `/api/documents/${open}`)).statusCode).toBe(403)
  })

  test('each change is audited', async () => {
    const { as, call, db, status, open } = await setUp()
    await status('sub-writer', open, 'archived')
    await status('sub-writer', open, 'active')
    await status('sub-writer', open, 'trashed')
    await call(as('sub-writer'), 'DELETE', `/api/documents/${open}`)
    const actions = await db
      .selectFrom('audit')
      .select('action')
      .where('target_id', '=', open)
      .where('action', '!=', 'document.create')
      .orderBy('id')
      .execute()
    expect(actions.map((row) => row.action)).toEqual([
      'document.archive',
      'document.restore',
      'document.trash',
      'document.delete',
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
    for (const [account, [change, list]] of Object.entries(expected)) {
      const session = account === '' ? '' : as(account)
      expect([
        (await call(session, 'PUT', `/api/documents/${open}/status`, { status: 'archived' }))
          .statusCode,
        (await call(session, 'GET', '/api/documents?status=archived')).statusCode,
      ]).toEqual([change, list])
      if (change === 204)
        await call(session, 'PUT', `/api/documents/${open}/status`, { status: 'active' })
    }
  })
})
