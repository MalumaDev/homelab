// The workspace's settings (interfaces.md `settings`; FR-B-20): every member reads them, so the client
// knows whether to offer emoji; administrators change them. Audited (FR-D-09).
import { errorResponse } from '@homelab/contract/errors'
import { settings, settingsView } from '@homelab/contract/settings'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import { z } from 'zod'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'

export const emojiOn = async (db: Kysely<DB>): Promise<boolean> => {
  const row = await db.selectFrom('settings').select('emoji').executeTakeFirst()
  return row?.emoji === 1
}

export const registerSettings = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  importLimit: number,
  now: () => Date,
): void => {
  app.get(
    '/api/settings',
    { schema: { response: { 200: settingsView, default: errorResponse } } },
    async (request, _reply) => {
      await authenticate(request)
      return { emoji: await emojiOn(db), importLimit }
    },
  )

  app.put(
    '/api/settings',
    { schema: { body: settings, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      if (!member.isAdmin) throw httpError(403, 'only an administrator changes the settings')
      await withAudit(
        db,
        async (trx) =>
          trx
            .updateTable('settings')
            .set({ emoji: request.body.emoji ? 1 : 0 })
            .execute(),
        () => ({
          actor: { member: member.id },
          action: 'settings.set',
          target: { kind: 'settings', id: 'emoji' },
          outcome: 'done',
        }),
        now,
      )
      return reply.code(204).send(null)
    },
  )
}
