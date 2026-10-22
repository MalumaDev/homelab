// The workspace's settings (interfaces.md `settings`; FR-B-20, FR-B-21): every member reads them, so the client
// knows whether to offer emoji and whether making a collection shared is asked; administrators change them, each
// setting changed one audit entry (FR-D-09).
import { errorResponse } from '@homelab/contract/errors'
import { settingsChange, settingsView } from '@homelab/contract/settings'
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

// Whether making a personal collection shared waits for an administrator (FR-B-21).
export const sharingApproval = async (db: Kysely<DB>): Promise<boolean> => {
  const row = await db.selectFrom('settings').select('sharing_approval').executeTakeFirst()
  return row?.sharing_approval !== 0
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
      return { emoji: await emojiOn(db), sharingApproval: await sharingApproval(db), importLimit }
    },
  )

  app.put(
    '/api/settings',
    { schema: { body: settingsChange, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      if (!member.isAdmin) throw httpError(403, 'only an administrator changes the settings')
      const { emoji, sharingApproval: approval } = request.body
      const changes = [
        ...(emoji === undefined ? [] : [{ id: 'emoji', set: { emoji: emoji ? 1 : 0 } }]),
        ...(approval === undefined
          ? []
          : [{ id: 'sharingApproval', set: { sharing_approval: approval ? 1 : 0 } }]),
      ]
      for (const change of changes)
        await withAudit(
          db,
          async (trx) => trx.updateTable('settings').set(change.set).execute(),
          () => ({
            actor: { member: member.id },
            action: 'settings.set',
            target: { kind: 'settings', id: change.id },
            outcome: 'done',
          }),
          now,
        )
      return reply.code(204).send(null)
    },
  )
}
