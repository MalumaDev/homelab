import { refusalWords } from '@homelab/contract/agents'
import { errorResponse } from '@homelab/contract/errors'
import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { collab, eventually } from '../test/collab.ts'

// Locks on documents (S8 step 7b; FR-C-16): an editor keeps everyone else, only agents, or everyone but their own
// agents to reading a document for a while; it ends by itself, by its editor, or by a collection administrator.
const setUp = async () => {
  const clock = { at: Date.parse('2026-11-26T10:00:00Z') }
  const context = await collab({}, () => new Date(clock.at))
  const { as, call, server, open } = context
  const tokenFor = async (account: string, name: string) =>
    String(
      field(
        (await call(as(account), 'POST', '/api/tokens', { name, access: 'write' })).json(),
        'token',
      ),
    )
  const append = async (token: string) =>
    server.inject({
      method: 'PUT',
      url: `/api/agent/documents/${open}`,
      headers: { authorization: `Bearer ${token}` },
      body: { append: 'A line.' },
    })
  const lock = async (account: string, body: object) =>
    call(as(account), 'PUT', `/api/documents/${open}/lock`, body)
  const view = async (account: string): Promise<unknown> =>
    (await call(as(account), 'GET', `/api/documents/${open}`)).json()
  return { ...context, clock, tokenFor, append, lock, view }
}

describe('locks on documents', () => {
  // Twice it waits for the check of rights, every two seconds, slower under the full gate.
  test('AC-C-16-1 a document locked for 30 minutes is only read by everyone else, members and agents, until it ends by itself or by its editor', async () => {
    const { as, call, connect, clock, tokenFor, append, lock, view, open } = await setUp()
    const nina = await connect('sub-coll-admin', open)
    const agent = await tokenFor('sub-coll-admin', 'Nina’s agent')

    const locked = await lock('sub-writer', { minutes: 30 })
    expect(locked.statusCode).toBe(200)
    const until = '2026-11-26T10:30:00.000Z'
    expect(locked.json()).toMatchObject({ by: { name: 'Writer' }, until, keepOut: 'everyone' })
    expect(await view('sub-coll-admin')).toMatchObject({
      editable: false,
      lock: { by: { name: 'Writer' }, until, mine: false, mayEnd: true },
    })
    expect(await view('sub-writer')).toMatchObject({ editable: true, lock: { mine: true } })
    await eventually(() => nina.told.some((each) => each.includes('read-only')), 10_000)
    const refused = await append(agent)
    expect(refused.statusCode).toBe(409)
    expect(refusalWords(errorResponse.parse(refused.json()))).toBe(
      `The document is locked by Writer until ${until}: it is only read until then.`,
    )
    // Another editor does not take it over.
    expect((await lock('sub-coll-admin', { minutes: 15 })).statusCode).toBe(409)

    // Its editor ends it.
    expect((await call(as('sub-writer'), 'DELETE', `/api/documents/${open}/lock`)).statusCode).toBe(
      204,
    )
    expect(await view('sub-coll-admin')).toMatchObject({ editable: true, lock: null })
    expect((await append(agent)).statusCode).toBe(200)

    // Extended, then over by itself at its time.
    await lock('sub-writer', { minutes: 15 })
    expect((await lock('sub-writer', { minutes: 30 })).json()).toMatchObject({ until })
    clock.at += 31 * 60_000
    await eventually(async () => field(await view('sub-coll-admin'), 'editable') === true, 10_000)
    expect((await append(agent)).statusCode).toBe(200)
  }, 30_000)

  test('AC-C-16-2 a lock against agents only, or against everyone but its editor’s agents; a collection administrator ends one, its editor told, the audit holding it', async () => {
    const { as, call, db, memberId, tokenFor, append, lock, view, open } = await setUp()
    const ninas = await tokenFor('sub-coll-admin', 'Nina’s agent')
    const graces = await tokenFor('sub-writer', 'Grace’s agent')

    await lock('sub-writer', { minutes: 60, keepOut: 'agents' })
    expect(await view('sub-coll-admin')).toMatchObject({ editable: true })
    expect((await append(ninas)).statusCode).toBe(409)
    expect((await append(graces)).statusCode).toBe(409)

    await lock('sub-writer', { minutes: 60, keepOut: 'others' })
    expect(await view('sub-coll-admin')).toMatchObject({ editable: false })
    expect((await append(ninas)).statusCode).toBe(409)
    expect((await append(graces)).statusCode).toBe(200)

    // Only its editor or a collection administrator ends it.
    expect((await call(as('sub-reader'), 'DELETE', `/api/documents/${open}/lock`)).statusCode).toBe(
      403,
    )
    expect(
      (await call(as('sub-coll-admin'), 'DELETE', `/api/documents/${open}/lock`)).statusCode,
    ).toBe(204)
    expect(await view('sub-coll-admin')).toMatchObject({ editable: true, lock: null })
    const told = await db
      .selectFrom('notifications')
      .select(['kind', 'actor_member'])
      .where('member_id', '=', await memberId('sub-writer'))
      .execute()
    expect(told).toEqual([{ kind: 'lock-ended', actor_member: await memberId('sub-coll-admin') }])
    const audited = await db
      .selectFrom('audit')
      .select(['action', 'actor_member', 'target_id'])
      .where('action', '=', 'document.unlock')
      .execute()
    expect(audited).toEqual([
      {
        action: 'document.unlock',
        actor_member: await memberId('sub-coll-admin'),
        target_id: open,
      },
    ])
  })
})
