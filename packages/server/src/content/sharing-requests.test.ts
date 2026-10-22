import { describe, expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { idOf, team } from '../test/team.ts'

// Reader's personal collection, Notes, with a page: staff invited to read (a group's invitation needs no answer),
// Writer to edit (accepted), Outsider to read (not answered yet).
const setUp = async () => {
  const context = await team()
  const { as, call, memberId } = context
  const notes = idOf(
    await call(as('sub-reader'), 'POST', '/api/collections', { name: 'Notes', kind: 'personal' }),
  )
  const page = idOf(
    await call(as('sub-reader'), 'POST', `/api/collections/${notes}/documents`, { title: 'Page' }),
  )
  const invite = async (right: string, subject: object) =>
    idOf(
      await call(as('sub-reader'), 'POST', `/api/collections/${notes}/invitations`, {
        right,
        subject,
      }),
    )
  await invite('read', { kind: 'group', name: 'staff' })
  const writer = await invite('edit', { kind: 'member', id: await memberId('sub-writer') })
  await call(as('sub-writer'), 'POST', `/api/invitations/${writer}/accept`)
  await invite('read', { kind: 'member', id: await memberId('sub-outsider') })
  const told = async (account: string) => {
    const answer: unknown = (await call(as(account), 'GET', '/api/notifications')).json()
    const list = field(answer, 'notifications')
    return Array.isArray(list) ? list.map((each: unknown) => each) : []
  }
  const ask = async (account: string) =>
    call(as(account), 'POST', `/api/collections/${notes}/sharing-request`)
  const state = async (): Promise<unknown> =>
    (await call(as('sub-reader'), 'GET', `/api/collections/${notes}/sharing-request`)).json()
  const waiting = async () => {
    const list = field(
      (await call(as('sub-admin'), 'GET', '/api/admin/sharing-requests')).json(),
      'requests',
    )
    return Array.isArray(list) ? list.map((each: unknown) => each) : []
  }
  const kindOf = async () =>
    field((await call(as('sub-reader'), 'GET', '/api/collections')).json(), 'collections')
  return { ...context, notes, page, told, ask, state, waiting, kindOf }
}

const collectionIn = (list: unknown, id: string): unknown =>
  Array.isArray(list) ? list.find((each: unknown) => field(each, 'id') === id) : undefined

// A personal collection made shared (FR-B-21): its owner asks; an administrator approves or declines, unless the
// approval is turned off in the settings.
describe('a personal collection made shared', () => {
  test('AC-B-21-1 only its owner asks; every administrator is told; until answered it stays personal and unread by them', async () => {
    const { as, call, notes, page, told, ask, state, waiting, kindOf } = await setUp()
    // Writer reads it, through her invitation, and may not ask; Outsider does not even see it.
    expect((await ask('sub-writer')).statusCode).toBe(403)
    expect((await ask('sub-outsider')).statusCode).toBe(404)
    const asked = await ask('sub-reader')
    expect(asked.statusCode).toBe(200)
    expect(asked.json()).toEqual({ state: 'waiting' })
    expect(await state()).toMatchObject({ state: 'waiting' })
    expect(await told('sub-admin')).toMatchObject([
      {
        kind: 'sharing-request',
        about: { kind: 'collection', id: notes, title: 'Notes' },
        actor: { name: 'Reader' },
      },
    ])
    expect(field(collectionIn(await kindOf(), notes), 'kind')).toBe('personal')
    expect((await call(as('sub-admin'), 'GET', `/api/documents/${page}`)).statusCode).toBe(404)
    // Asked again while waiting: still one.
    await ask('sub-reader')
    expect(await waiting()).toHaveLength(1)
  })

  test('AC-B-21-2 the administrators see what each invitation becomes; approved, it is shared, its owner told, no way back', async () => {
    const { as, call, notes, page, told, ask, waiting, kindOf } = await setUp()
    await ask('sub-reader')
    const [request] = await waiting()
    expect(request).toMatchObject({
      collection: 'Notes',
      owner: 'Reader',
      becomes: [
        { name: 'staff', group: true, role: 'reader' },
        { name: 'Writer', group: false, role: 'writer' },
        { name: 'Outsider', group: false, role: 'dropped' },
      ],
    })
    const id = String(field(request, 'id'))
    expect(
      (await call(as('sub-writer'), 'POST', `/api/admin/sharing-requests/${id}/approve`))
        .statusCode,
    ).toBe(403)
    expect(
      (await call(as('sub-admin'), 'POST', `/api/admin/sharing-requests/${id}/approve`)).statusCode,
    ).toBe(204)
    expect(field(collectionIn(await kindOf(), notes), 'kind')).toBe('shared')
    expect(field(collectionIn(await kindOf(), notes), 'role')).toBe('admin')
    const roles = field(
      (await call(as('sub-admin'), 'GET', `/api/collections/${notes}/roles`)).json(),
      'roles',
    )
    const named = (Array.isArray(roles) ? roles : []).map((role: unknown) => {
      const subject = field(role, 'subject')
      return `${String(field(role, 'right'))} ${String(field(subject, 'name') ?? field(subject, 'id'))}`
    })
    expect(named.toSorted()).toEqual([`admin Reader`, `edit Writer`, 'read staff'].toSorted())
    // The administrators read it as any shared collection; the unanswered invitation is gone.
    expect((await call(as('sub-admin'), 'GET', `/api/documents/${page}`)).statusCode).toBe(200)
    expect((await call(as('sub-outsider'), 'GET', `/api/documents/${page}`)).statusCode).toBe(404)
    expect(await told('sub-reader')).toMatchObject([
      {
        kind: 'sharing-approved',
        about: { kind: 'collection', id: notes },
        actor: { name: 'Admin' },
      },
    ])
    // Shared, it is asked no more, and answered no more.
    expect((await ask('sub-reader')).statusCode).toBe(409)
    expect(
      (await call(as('sub-admin'), 'POST', `/api/admin/sharing-requests/${id}/approve`)).statusCode,
    ).toBe(409)
    expect(await waiting()).toEqual([])
  })

  test('AC-B-21-3 declined with a reason: it stays personal, the owner is told why, and may ask again', async () => {
    const { as, call, notes, told, ask, state, waiting, kindOf } = await setUp()
    await ask('sub-reader')
    const id = String(field((await waiting())[0], 'id'))
    expect(
      (
        await call(as('sub-admin'), 'POST', `/api/admin/sharing-requests/${id}/decline`, {
          reason: 'Move the shared pages to Team instead.',
        })
      ).statusCode,
    ).toBe(204)
    expect(field(collectionIn(await kindOf(), notes), 'kind')).toBe('personal')
    expect(await told('sub-reader')).toMatchObject([
      {
        kind: 'sharing-declined',
        text: 'Move the shared pages to Team instead.',
        actor: { name: 'Admin' },
      },
    ])
    expect(await state()).toMatchObject({
      state: 'declined',
      by: 'Admin',
      reason: 'Move the shared pages to Team instead.',
    })
    expect((await ask('sub-reader')).json()).toEqual({ state: 'waiting' })
  })

  test('AC-B-21-4 the approval turned off, in the audit: the owner’s confirmation shares it at once, the administrators told', async () => {
    const { as, call, notes, told, ask, kindOf, db } = await setUp()
    expect(
      field((await call(as('sub-reader'), 'GET', '/api/settings')).json(), 'sharingApproval'),
    ).toBe(true)
    expect(
      (await call(as('sub-writer'), 'PUT', '/api/settings', { sharingApproval: false })).statusCode,
    ).toBe(403)
    expect(
      (await call(as('sub-admin'), 'PUT', '/api/settings', { sharingApproval: false })).statusCode,
    ).toBe(204)
    expect(field((await call(as('sub-reader'), 'GET', '/api/settings')).json(), 'emoji')).toBe(
      false,
    )
    const audit = await db
      .selectFrom('audit')
      .select(['action', 'target_id'])
      .where('action', '=', 'settings.set')
      .execute()
    expect(audit).toEqual([{ action: 'settings.set', target_id: 'sharingApproval' }])
    expect((await ask('sub-writer')).statusCode).toBe(403)
    expect((await ask('sub-reader')).json()).toEqual({ state: 'shared' })
    expect(field(collectionIn(await kindOf(), notes), 'kind')).toBe('shared')
    expect(await told('sub-admin')).toMatchObject([
      {
        kind: 'sharing-done',
        about: { kind: 'collection', id: notes, title: 'Notes' },
        actor: { name: 'Reader' },
      },
    ])
  })

  test('every role on each route; no session, nothing (NFR-015)', async () => {
    const { as, call, notes } = await setUp()
    const roles = ['sub-reader', 'sub-writer', 'sub-coll-admin', 'sub-admin', 'sub-outsider']
    const got = []
    for (const role of roles)
      got.push(
        (await call(as(role), 'GET', `/api/collections/${notes}/sharing-request`)).statusCode,
        (await call(as(role), 'GET', '/api/admin/sharing-requests')).statusCode,
      )
    expect(got).toEqual([200, 403, 403, 403, 404, 403, 404, 200, 404, 403])
    expect((await call('', 'POST', `/api/collections/${notes}/sharing-request`)).statusCode).toBe(
      401,
    )
  })
})
