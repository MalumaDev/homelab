import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { idOf, team } from '../test/team.ts'

const staffRead = { right: 'read', subject: { kind: 'group', name: 'staff' } }

const tokenOf = (response: { readonly json: () => unknown }) =>
  String(field(response.json(), 'token'))

// "Team" (with "Open" and "Secret") and a second shared collection, "Other", that the collection
// administrator of Team does not administer.
const setUp = async (settings: Readonly<Record<string, string>> = {}) => {
  const context = await team(settings)
  const { as, call } = context
  const other = idOf(
    await call(as('sub-admin'), 'POST', '/api/collections', { name: 'Other', kind: 'shared' }),
  )
  await call(as('sub-admin'), 'PUT', `/api/collections/${other}/roles`, { roles: [staffRead] })
  const elsewhere = idOf(
    await call(as('sub-admin'), 'POST', `/api/collections/${other}/documents`, {
      title: 'Elsewhere',
    }),
  )
  const share = async (account: string, documentId: string) =>
    call(as(account), 'POST', `/api/documents/${documentId}/share`)
  const visit = async (token: string) => call('', 'GET', `/api/public/shares/${token}`)
  const list = async (account: string) => {
    const shares = field((await call(as(account), 'GET', '/api/shares')).json(), 'shares')
    return (Array.isArray(shares) ? shares : []).map((each: unknown) =>
      field(each, 'documentTitle'),
    )
  }
  return { ...context, other, elsewhere, share, visit, list }
}

// Public share links (FR-A-15 to FR-A-18).
describe('share links', () => {
  test('AC-A-15-1 an editor who asks twice gets the same link', async () => {
    const { open: openDoc, share } = await setUp()
    const first = await share('sub-writer', openDoc)
    expect(first.statusCode).toBe(200)
    expect(tokenOf(await share('sub-writer', openDoc))).toBe(tokenOf(first))
  })

  test('AC-A-15-2 a member who may only read a document cannot share it', async () => {
    const { open: openDoc, share } = await setUp()
    expect((await share('sub-reader', openDoc)).statusCode).toBe(403)
  })

  test('AC-A-16-1 without a session, a link shows the title and content only', async () => {
    const { as, call, open: openDoc, share, visit } = await setUp()
    await call(as('sub-writer'), 'POST', `/api/documents/${openDoc}/documents`, { title: 'Child' })
    const shown = await visit(tokenOf(await share('sub-writer', openDoc)))
    expect(shown.statusCode).toBe(200)
    // Its title, its markdown and its JSON: nothing else about it.
    const answer: unknown = shown.json()
    expect(
      typeof answer === 'object' && answer !== null ? Object.keys(answer).toSorted() : [],
    ).toEqual(['body', 'content', 'title'])
    expect(answer).toMatchObject({ title: 'Open', body: '', content: { type: 'doc' } })
  })

  test('AC-A-16-2 every token holds at least 160 random bits', async () => {
    const { as, call, team: collection, share } = await setUp()
    const tokens = new Set<string>()
    for (let n = 0; n < 20; n += 1) {
      const id = idOf(
        await call(as('sub-writer'), 'POST', `/api/collections/${collection}/documents`, {
          title: `Doc ${String(n)}`,
        }),
      )
      tokens.add(tokenOf(await share('sub-writer', id)))
    }
    expect(tokens.size).toBe(20)
    for (const token of tokens) {
      expect(token).toMatch(/^[\w-]+$/)
      expect(Buffer.from(token, 'base64url').length * 8).toBeGreaterThanOrEqual(160)
    }
  })

  test('AC-A-17-1 a revoked link says the share no longer exists, and shows nothing of the document', async () => {
    const { as, call, open: openDoc, share, visit } = await setUp()
    const created = await share('sub-writer', openDoc)
    await call(as('sub-writer'), 'DELETE', `/api/shares/${String(field(created.json(), 'id'))}`)
    const shown = await visit(tokenOf(created))
    expect(shown.statusCode).toBe(404)
    expect(JSON.stringify(shown.json())).not.toContain('Open')
    expect(field(shown.json(), 'code')).toBe('share_gone')
    expect(field((await visit('never-made-0000000000000000000000')).json(), 'code')).toBe(
      'share_gone',
    )
    // Asked again, a new link is made.
    expect(tokenOf(await share('sub-writer', openDoc))).not.toBe(tokenOf(created))
  })

  test('a link is revoked by an editor, a collection administrator or an administrator, never a reader', async () => {
    const { as, call, open: openDoc, share } = await setUp()
    const revoke = async (account: string) => {
      const created = await share('sub-writer', openDoc)
      return (
        await call(as(account), 'DELETE', `/api/shares/${String(field(created.json(), 'id'))}`)
      ).statusCode
    }
    expect(await revoke('sub-reader')).toBe(403)
    expect(await revoke('sub-outsider')).toBe(404)
    expect(await revoke('sub-writer')).toBe(204)
    expect(await revoke('sub-coll-admin')).toBe(204)
    expect(await revoke('sub-admin')).toBe(204)
  })

  test('AC-A-18-1 each member lists the links they made, with document, date and views; an administrator lists all', async () => {
    const { as, call, team: collection, open: openDoc, share, visit, list } = await setUp()
    const mine = idOf(
      await call(as('sub-admin'), 'POST', `/api/collections/${collection}/documents`, {
        title: 'Mine',
      }),
    )
    await share('sub-admin', mine)
    await visit(tokenOf(await share('sub-writer', openDoc)))
    expect(await list('sub-writer')).toEqual(['Open'])
    expect(await list('sub-admin')).toEqual(expect.arrayContaining(['Open', 'Mine']))
    const rows: unknown = field(
      (await call(as('sub-writer'), 'GET', '/api/shares')).json(),
      'shares',
    )
    const row: unknown = Array.isArray(rows) ? rows[0] : undefined
    expect(row).toMatchObject({ documentId: openDoc, documentTitle: 'Open', views: 1 })
    expect(Number.isNaN(Date.parse(String(field(row, 'createdAt'))))).toBe(false)
  })

  test('AC-A-18-2 a collection administrator lists and revokes the links of their collection only', async () => {
    const { as, call, open: openDoc, elsewhere, share, list } = await setUp()
    await share('sub-writer', openDoc)
    const theirs = await share('sub-admin', elsewhere)
    expect(await list('sub-coll-admin')).toEqual(['Open'])
    const refused = await call(
      as('sub-coll-admin'),
      'DELETE',
      `/api/shares/${String(field(theirs.json(), 'id'))}`,
    )
    expect(refused.statusCode).toBe(404)
  })

  test('AC-A-18-3 an administrator does not list the links of a personal collection; its owner does', async () => {
    const { as, call, share, list } = await setUp()
    const notes = idOf(
      await call(as('sub-writer'), 'POST', '/api/collections', { name: 'Notes', kind: 'personal' }),
    )
    const diary = idOf(
      await call(as('sub-writer'), 'POST', `/api/collections/${notes}/documents`, {
        title: 'Diary',
      }),
    )
    await share('sub-writer', diary)
    expect(await list('sub-writer')).toContain('Diary')
    expect(await list('sub-admin')).not.toContain('Diary')
  })

  test('creating and revoking a link are audited, the token never', async () => {
    const { as, call, db, open: openDoc, share, visit, logs } = await setUp()
    const created = await share('sub-writer', openDoc)
    await visit(tokenOf(created))
    await call(as('sub-writer'), 'DELETE', `/api/shares/${String(field(created.json(), 'id'))}`)
    const actions = await db
      .selectFrom('audit')
      .select(['action', 'target_kind'])
      .where('action', 'like', 'share.%')
      .execute()
    expect(actions).toEqual([
      { action: 'share.create', target_kind: 'document' },
      { action: 'share.revoke', target_kind: 'document' },
    ])
    const token = tokenOf(created)
    expect(JSON.stringify(await db.selectFrom('audit').selectAll().execute())).not.toContain(token)
    expect(logs.join('')).not.toContain(token)
    // The address was logged, without its token.
    expect(logs.join('')).toContain('/api/public/shares/…')
  })

  test('opening a link counts a view, and too many opens from one address are refused for a while', async () => {
    const { open: openDoc, share, visit } = await setUp({ HOMELAB_SHARE_LIMIT: '3' })
    const token = tokenOf(await share('sub-writer', openDoc))
    expect((await visit(token)).statusCode).toBe(200)
    expect((await visit(token)).statusCode).toBe(200)
    expect((await visit(token)).statusCode).toBe(200)
    expect((await visit(token)).statusCode).toBe(429)
  })

  test('an editor reads a document’s live link without making one; a reader may not', async () => {
    const { as, call, open: openDoc, share } = await setUp()
    const live = async (account: string) =>
      call(account === '' ? '' : as(account), 'GET', `/api/documents/${openDoc}/share`)
    expect((await live('sub-writer')).json()).toEqual({ link: null })
    const made = await share('sub-admin', openDoc)
    expect(field((await live('sub-writer')).json(), 'link')).toEqual(made.json())
    expect((await live('sub-reader')).statusCode).toBe(403)
    expect((await live('sub-outsider')).statusCode).toBe(404)
    expect((await live('')).statusCode).toBe(401)
  })

  test('Twemoji drawings are served without a session, by their code points only', async () => {
    const { call } = await setUp()
    expect((await call('', 'GET', '/emoji/1f680.svg')).statusCode).not.toBe(302)
    expect((await call('', 'GET', '/emoji/..%2Fpackage.json')).statusCode).toBe(400)
  })

  test('the page of a link opens without a session, never sent to sign in', async () => {
    const { call } = await setUp()
    const page = await call('', 'GET', '/s/some-token')
    expect(page.statusCode).not.toBe(302)
    expect(page.headers.location).toBeUndefined()
  })

  test('a link to a document the member may not read cannot be made', async () => {
    const { secret, share } = await setUp()
    expect((await share('sub-reader', secret)).statusCode).toBe(404)
  })

  test('the routes answer each role as the rule says (NFR-015)', async () => {
    const { as, call, open: openDoc } = await setUp()
    const expected: Record<string, readonly [number, number]> = {
      '': [401, 401],
      'sub-outsider': [404, 200],
      'sub-reader': [403, 200],
      'sub-writer': [200, 200],
      'sub-coll-admin': [200, 200],
      'sub-admin': [200, 200],
    }
    for (const [account, [create, listing]] of Object.entries(expected)) {
      const session = account === '' ? '' : as(account)
      expect([
        (await call(session, 'POST', `/api/documents/${openDoc}/share`)).statusCode,
        (await call(session, 'GET', '/api/shares')).statusCode,
      ]).toEqual([create, listing])
    }
  })

  test('AC-B-24-3 a share link carries the document as the editor stored it, colour and merged cells kept', async () => {
    const { db, open: openDoc, share, visit } = await setUp()
    const stored = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'red',
              marks: [{ type: 'textStyle', attrs: { color: 'var(--hue-red-ink)' } }],
            },
          ],
        },
        {
          type: 'table',
          content: [
            {
              type: 'tableRow',
              content: [
                { type: 'tableCell', attrs: { colspan: 2 }, content: [{ type: 'paragraph' }] },
              ],
            },
          ],
        },
      ],
    }
    const token = tokenOf(await share('sub-writer', openDoc))
    expect(field((await visit(token)).json(), 'content')).toMatchObject({ type: 'doc' })
    await db
      .updateTable('documents')
      .set({ content: JSON.stringify(stored), body: 'red' })
      .where('id', '=', openDoc)
      .execute()
    expect(field((await visit(token)).json(), 'content')).toEqual(stored)
  })
})
