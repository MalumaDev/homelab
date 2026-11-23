// A shared collection with every role, for the access tests (FR-A-07 to FR-A-11).
import { randomUUID } from 'node:crypto'
import type { Channel } from '../content/notifications.ts'
import type { Scan } from '../git/ssh.ts'
import { field, start } from './app.ts'
import { identityProvider, signIn } from './identity-provider.ts'

export const idOf = (response: { readonly json: () => unknown }): string =>
  String(field(response.json(), 'id'))

// A shared collection where staff read, editors edit, and one member administers it; "Secret" lets only
// editors read it (FR-A-07 to FR-A-09).
export const team = async (
  settings: Readonly<Record<string, string>> = {},
  now: () => Date = () => new Date(),
  channels: readonly Channel[] = [],
  scanSsh?: Scan,
) => {
  const idp = await identityProvider()
  idp.accounts.set('sub-reader', { name: 'Reader', groups: ['staff'] })
  idp.accounts.set('sub-writer', {
    name: 'Writer',
    email: 'writer@example.test',
    groups: ['staff', 'editors'],
  })
  idp.accounts.set('sub-coll-admin', { name: 'Collection admin', groups: [] })
  idp.accounts.set('sub-admin', { name: 'Admin', groups: ['kb-admins'] })
  idp.accounts.set('sub-outsider', { name: 'Outsider', groups: ['guests'] })
  const { server, db, logs, dataDir } = await start(idp.issuer, settings, now, channels, scanSsh)
  const sessions = new Map<string, string>()
  for (const account of [
    'sub-reader',
    'sub-writer',
    'sub-coll-admin',
    'sub-admin',
    'sub-outsider',
  ]) {
    sessions.set(account, (await signIn(server, idp, account)).session?.value ?? '')
  }
  const as = (account: string) => sessions.get(account) ?? ''
  const call = async (
    session: string,
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    url: string,
    body?: object,
  ) =>
    server.inject({ method, url, cookies: { homelab_session: session }, ...(body ? { body } : {}) })
  const collection = idOf(
    await call(as('sub-admin'), 'POST', '/api/collections', { name: 'Team', kind: 'shared' }),
  )
  const open = idOf(
    await call(as('sub-admin'), 'POST', `/api/collections/${collection}/documents`, {
      title: 'Open',
    }),
  )
  const secret = idOf(
    await call(as('sub-admin'), 'POST', `/api/collections/${collection}/documents`, {
      title: 'Secret',
    }),
  )
  const memberId = async (subject: string) =>
    (
      await db
        .selectFrom('members')
        .select('id')
        .where('subject', '=', subject)
        .executeTakeFirstOrThrow()
    ).id
  const grant = async (
    document: string | null,
    right: string,
    kind: string,
    subject: string | null,
  ) =>
    db
      .insertInto('permissions')
      .values({
        id: randomUUID(),
        collection_id: collection,
        document_id: document,
        right,
        subject_kind: kind,
        subject,
      })
      .execute()
  await grant(null, 'read', 'group', 'staff')
  await grant(null, 'edit', 'group', 'editors')
  await grant(null, 'admin', 'member', await memberId('sub-coll-admin'))
  await grant(secret, 'read', 'group', 'editors')
  // The provider now reports other groups; the member signs in again with them (FR-A-03).
  const signInAgain = async (account: string, groups: readonly string[]) => {
    const claims = idp.accounts.get(account)
    if (claims !== undefined) idp.accounts.set(account, { ...claims, groups: [...groups] })
    sessions.set(account, (await signIn(server, idp, account)).session?.value ?? '')
  }
  return {
    as,
    call,
    db,
    dataDir,
    logs,
    server,
    grant,
    memberId,
    signInAgain,
    team: collection,
    open,
    secret,
  }
}
