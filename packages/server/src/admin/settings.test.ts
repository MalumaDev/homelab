import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { team } from '../test/team.ts'

const setUp = async () => {
  const context = await team()
  const { as, call } = context
  const emoji = async (account: string) =>
    field((await call(as(account), 'GET', '/api/settings')).json(), 'emoji')
  const turn = async (account: string, on: boolean) =>
    call(as(account), 'PUT', '/api/settings', { emoji: on })
  const setIcon = async (icon: object) =>
    call(as('sub-writer'), 'PUT', `/api/documents/${context.open}/icon`, { icon })
  return { ...context, emoji, turn, setIcon }
}

// The workspace's settings (FR-B-20: emoji icons, off by default, turned on by an administrator).
describe('settings', () => {
  test('AC-B-20-2 emoji are off until an administrator turns them on, and then an icon may be one emoji', async () => {
    const { emoji, turn, setIcon } = await setUp()
    expect(await emoji('sub-reader')).toBe(false)
    expect((await setIcon({ kind: 'emoji', emoji: '🚀' })).statusCode).toBe(400)
    expect((await turn('sub-admin', true)).statusCode).toBe(204)
    expect(await emoji('sub-reader')).toBe(true)
    expect((await setIcon({ kind: 'emoji', emoji: '🚀' })).statusCode).toBe(204)
    expect((await setIcon({ kind: 'emoji', emoji: '👩🏽‍🚀' })).statusCode).toBe(204)
    expect((await setIcon({ kind: 'emoji', emoji: '🚀🚀' })).statusCode).toBe(400)
    expect((await setIcon({ kind: 'emoji', emoji: 'a' })).statusCode).toBe(400)
  })

  test('only an administrator changes a setting, and the change is audited', async () => {
    const { db, emoji, turn } = await setUp()
    expect((await turn('sub-coll-admin', true)).statusCode).toBe(403)
    expect(await emoji('sub-reader')).toBe(false)
    await turn('sub-admin', true)
    await turn('sub-admin', false)
    expect(await emoji('sub-reader')).toBe(false)
    const actions = await db
      .selectFrom('audit')
      .select(['action', 'target_kind'])
      .where('action', '=', 'settings.set')
      .execute()
    expect(actions).toEqual([
      { action: 'settings.set', target_kind: 'settings' },
      { action: 'settings.set', target_kind: 'settings' },
    ])
  })

  test('the routes answer each role as the rule says (NFR-015)', async () => {
    const { as, call } = await setUp()
    const expected: Record<string, readonly [number, number]> = {
      '': [401, 401],
      'sub-outsider': [200, 403],
      'sub-reader': [200, 403],
      'sub-writer': [200, 403],
      'sub-coll-admin': [200, 403],
      'sub-admin': [200, 204],
    }
    for (const [account, [read, change]] of Object.entries(expected)) {
      const session = account === '' ? '' : as(account)
      expect([
        (await call(session, 'GET', '/api/settings')).statusCode,
        (await call(session, 'PUT', '/api/settings', { emoji: false })).statusCode,
      ]).toEqual([read, change])
    }
  })
})
