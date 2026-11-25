import { describe, expect, test } from 'vitest'
import { collab, eventually, holds, type } from '../test/collab.ts'
import { idOf } from '../test/team.ts'

// Closed by the server: the client is told and is no longer let in.
const closed = async (connection: {
  readonly provider: { readonly isAuthenticated: boolean }
}): Promise<void> => eventually(() => !connection.provider.isAuthenticated, 3000)

// A personal collection of the reader's with a document, on a clock the test moves; stored every 100 ms.
const setUp = async () => {
  let at = new Date('2026-11-25T09:00:00.000Z')
  const context = await collab({ HOMELAB_COLLAB_DEBOUNCE_MS: '100' }, () => at)
  const { as, call } = context
  const notes = idOf(
    await call(as('sub-reader'), 'POST', '/api/collections', { name: 'Notes', kind: 'personal' }),
  )
  const diary = idOf(
    await call(as('sub-reader'), 'POST', `/api/collections/${notes}/documents`, { title: 'Diary' }),
  )
  const base = `/api/admin/personal-collections/${notes}`
  const later = (minutes: number) => {
    at = new Date(at.getTime() + minutes * 60_000)
  }
  return { ...context, notes, diary, base, later }
}

// A document left open keeps no right its member has lost (FR-A-20, FR-B-17; task-114).
describe('rights lost while a document is open', () => {
  test('AC-A-20-3 an administrator’s connection through emergency access closes when it is ended, and when its time runs out', async () => {
    const { as, call, connect, base, diary, later } = await setUp()
    const start = async () =>
      call(as('sub-admin'), 'POST', `${base}/emergency`, { reason: 'Owner on leave' })
    expect((await start()).statusCode).toBe(200)
    const ended = await connect('sub-admin', diary)
    expect((await call(as('sub-admin'), 'DELETE', `${base}/emergency`)).statusCode).toBe(204)
    await closed(ended)
    expect((await start()).statusCode).toBe(200)
    const expired = await connect('sub-admin', diary)
    later(61)
    await closed(expired)
  })

  test('AC-B-17-3 archived: its owner’s open connection turns read-only at once, and no one is invited or uninvited', async () => {
    const { as, call, connect, base, notes, diary, body, memberId } = await setUp()
    const invited = idOf(
      await call(as('sub-reader'), 'POST', `/api/collections/${notes}/invitations`, {
        right: 'read',
        subject: { kind: 'member', id: await memberId('sub-writer') },
      }),
    )
    const owner = await connect('sub-reader', diary)
    type(owner.doc, 'before')
    await eventually(async () => (await body('sub-reader', diary)).includes('before'))
    expect(
      (await call(as('sub-admin'), 'PUT', `${base}/archived`, { archived: true, reason: 'Gone' }))
        .statusCode,
    ).toBe(204)
    await eventually(() => owner.told.some((message) => message.includes('read-only')), 3000)
    type(owner.doc, 'after')
    expect(holds(owner.doc, 'after')).toBe(true)
    owner.provider.destroy()
    await eventually(async () => (await body('sub-reader', diary)).includes('before'))
    expect(await body('sub-reader', diary)).not.toContain('after')
    expect(
      (
        await call(as('sub-reader'), 'POST', `/api/collections/${notes}/invitations`, {
          right: 'read',
          subject: { kind: 'member', id: await memberId('sub-coll-admin') },
        })
      ).statusCode,
    ).toBe(403)
    expect((await call(as('sub-reader'), 'DELETE', `/api/invitations/${invited}`)).statusCode).toBe(
      403,
    )
  })

  test('AC-B-17-3 given away: its former owner’s open connection closes', async () => {
    const { as, call, connect, base, diary, memberId } = await setUp()
    const former = await connect('sub-reader', diary)
    expect(
      (
        await call(as('sub-admin'), 'POST', `${base}/owner`, {
          to: await memberId('sub-writer'),
          reason: 'Left the team',
        })
      ).statusCode,
    ).toBe(204)
    await closed(former)
    expect(former.told.some((message) => message.includes('read-only'))).toBe(true)
  })
})
