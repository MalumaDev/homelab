// Local accounts administered (interfaces.md `admin-accounts`; FR-A-21, FR-A-22): made by an administrator with
// a name, groups and a temporary password; their name and groups changed; disabled and enabled; a temporary
// password set for a forgotten one. Disabling and a temporary password end the account's sessions, and its open
// documents close at the real-time check (task-114). Each action audited, never with a password.
import {
  accountChange,
  accountDisabled,
  newAccount,
  temporaryPassword,
} from '@homelab/contract/admin-members'
import { created } from '@homelab/contract/content'
import { errorResponse } from '@homelab/contract/errors'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import { z } from 'zod'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { Member } from '../identity/identity.ts'
import { hashPassword, makeAccount } from '../identity/passwords.ts'
import type { DB } from '../storage/database-types.ts'

const byId = z.object({ id: z.string() })

// Every session of a member ended (FR-A-21, FR-A-22).
const endSessions = async (trx: Kysely<DB>, id: string) =>
  trx.deleteFrom('sessions').where('member_id', '=', id).execute()

export const registerAccounts = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  now: () => Date,
): void => {
  const administrator = async (request: FastifyRequest): Promise<Member> => {
    const member = await authenticate(request)
    if (!member.isAdmin) throw httpError(403, 'only an administrator administers accounts')
    return member
  }
  const audited = async (
    actor: string,
    action: string,
    id: string,
    change: Parameters<typeof withAudit>[1],
  ) =>
    withAudit(
      db,
      change,
      () => ({ actor: { member: actor }, action, target: { kind: 'member', id }, outcome: 'done' }),
      now,
    )
  // A local account's member, else 404.
  const account = async (id: string) => {
    const row = await db
      .selectFrom('local_accounts')
      .select('member_id')
      .where('member_id', '=', id)
      .executeTakeFirst()
    if (row === undefined) throw httpError(404, 'no such account')
    return row.member_id
  }

  app.post(
    '/api/admin/accounts',
    {
      logLevel: 'warn',
      schema: { body: newAccount, response: { 201: created, default: errorResponse } },
    },
    async (request, reply) => {
      const by = await administrator(request)
      const taken = await db
        .selectFrom('local_accounts')
        .select('member_id')
        .where('username', '=', request.body.username.toLowerCase())
        .executeTakeFirst()
      if (taken !== undefined) throw httpError(409, 'the username is taken')
      // Its first password is a temporary one, changed at its first sign-in (FR-A-22).
      const id = await withAudit(
        db,
        async (trx) => makeAccount(trx, { ...request.body, mustChange: true }, now().toISOString()),
        (made) => ({
          actor: { member: by.id },
          action: 'account.create',
          target: { kind: 'member', id: made },
          outcome: 'done',
        }),
        now,
      )
      return reply.code(201).send({ id })
    },
  )

  app.put(
    '/api/admin/accounts/:id',
    {
      schema: {
        params: byId,
        body: accountChange,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const by = await administrator(request)
      const id = await account(request.params.id)
      await audited(by.id, 'account.update', id, async (trx) =>
        trx
          .updateTable('members')
          .set({ display_name: request.body.name, groups: JSON.stringify(request.body.groups) })
          .where('id', '=', id)
          .execute(),
      )
      return reply.code(204).send(null)
    },
  )

  app.put(
    '/api/admin/accounts/:id/disabled',
    {
      schema: {
        params: byId,
        body: accountDisabled,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const by = await administrator(request)
      const id = await account(request.params.id)
      const { disabled } = request.body
      // Never one's own: the last administrator would lock everyone out (AC-A-21-3).
      if (disabled && id === by.id)
        throw httpError(409, 'an administrator does not disable their own account', 'own-account')
      await audited(by.id, disabled ? 'account.disable' : 'account.enable', id, async (trx) => {
        await trx
          .updateTable('local_accounts')
          .set({ disabled_at: disabled ? now().toISOString() : null })
          .where('member_id', '=', id)
          .execute()
        if (disabled) await endSessions(trx, id)
      })
      return reply.code(204).send(null)
    },
  )

  app.post(
    '/api/admin/accounts/:id/password',
    {
      logLevel: 'warn',
      schema: {
        params: byId,
        body: temporaryPassword,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const by = await administrator(request)
      const id = await account(request.params.id)
      const hash = await hashPassword(request.body.password)
      await audited(by.id, 'account.reset', id, async (trx) => {
        await trx
          .updateTable('local_accounts')
          .set({ password_hash: hash, must_change: 1, failures: 0, paused_until: null })
          .where('member_id', '=', id)
          .execute()
        await endSessions(trx, id)
      })
      return reply.code(204).send(null)
    },
  )
}
