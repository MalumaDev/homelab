// Locks on documents (FR-C-16): an editor locks a document for 15 minutes, 30, an hour or two, keeping everyone
// else, only agents, or everyone but their own agents to reading it; takes it again to extend or change it; ends it.
// A collection administrator ends another's, audited, its editor told. A lock past its time is removed by the
// real-time module's check of rights, within seconds (`endExpiredLocks`).
import { documentLock, newLock } from '@homelab/contract/content'
import { errorResponse } from '@homelab/contract/errors'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import { z } from 'zod'
import { httpError, type App } from '../app.ts'
import { documentAt, type Lock } from '../access/places.ts'
import { withAudit } from '../audit/audit.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'
import type { Notifier } from './notifications.ts'

const byId = z.object({ id: z.string() })

// A lock as its document's reader sees it.
export const lockView = (lock: Lock, member: Member, administers: boolean) => ({
  by: { id: lock.memberId, name: lock.name },
  until: lock.until,
  keepOut: lock.keepOut,
  mine: lock.memberId === member.id,
  mayEnd: lock.memberId === member.id || administers,
})

// The refusal of a change while a lock keeps its maker to reading, naming who locked it and until when.
export const lockedError = (lock: Lock) =>
  httpError(409, 'the document is locked', 'locked', [
    { path: 'lock.by', code: 'locked', value: lock.name },
    { path: 'lock.until', code: 'locked', value: lock.until },
  ])

export const registerLocks = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  now: () => Date,
  notifier: Notifier,
): void => {
  app.put(
    '/api/documents/:id/lock',
    {
      schema: {
        params: byId,
        body: newLock,
        response: { 200: documentLock, default: errorResponse },
      },
    },
    async (request, _reply) => {
      const member = await authenticate(request)
      const found = await documentAt(db, member, request.params.id)
      if (found === undefined) throw httpError(404, 'no such document')
      if (found.lock !== undefined && found.lock.memberId !== member.id)
        throw lockedError(found.lock)
      if (!found.rights.edit) throw httpError(403, 'only an editor locks a document')
      const row = {
        document_id: request.params.id,
        member_id: member.id,
        keep_out: request.body.keepOut,
        until: new Date(now().getTime() + request.body.minutes * 60_000).toISOString(),
      }
      await db
        .insertInto('document_locks')
        .values(row)
        .onConflict((conflict) =>
          conflict
            .column('document_id')
            .doUpdateSet({ member_id: row.member_id, keep_out: row.keep_out, until: row.until }),
        )
        .execute()
      return lockView(
        { memberId: member.id, name: member.name, keepOut: row.keep_out, until: row.until },
        member,
        found.rights.administer,
      )
    },
  )

  app.delete(
    '/api/documents/:id/lock',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      const found = await documentAt(db, member, request.params.id)
      if (found === undefined) throw httpError(404, 'no such document')
      const { lock } = found
      if (lock === undefined) return reply.code(204).send(null)
      if (lock.memberId === member.id) {
        await db.deleteFrom('document_locks').where('document_id', '=', request.params.id).execute()
        return reply.code(204).send(null)
      }
      if (!found.rights.administer)
        throw httpError(403, 'only its editor or a collection administrator ends a lock')
      // Another's, ended early by a collection administrator: audited, its editor told.
      await withAudit(
        db,
        async (trx) =>
          trx.deleteFrom('document_locks').where('document_id', '=', request.params.id).execute(),
        () => ({
          actor: { member: member.id },
          action: 'document.unlock',
          target: { kind: 'document', id: request.params.id },
          outcome: 'done',
        }),
        now,
      )
      await notifier.send(
        'lock-ended',
        { kind: 'document', id: request.params.id },
        member.id,
        null,
        [lock.memberId],
      )
      return reply.code(204).send(null)
    },
  )
}
