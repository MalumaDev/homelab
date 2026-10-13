// A document's lifecycle (components.md `content`; FR-B-07 to FR-B-09): an editor archives it or moves it to
// the trash, its children with it, and restores it where it was; from the trash only, deletes it for good,
// its children, permissions and links with it. Every change is audited (FR-D-09).
import {
  statusChange,
  statusList,
  statusQuery,
  type DocumentStatus,
} from '@homelab/contract/content'
import { errorResponse } from '@homelab/contract/errors'
import type { FastifyRequest } from 'fastify'
import { sql, type Kysely } from 'kysely'
import { z } from 'zod'
import { documentAt, placesOf } from '../access/places.ts'
import { rightsAt } from '../access/rights.ts'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'

const byId = z.object({ id: z.string() })

const actions: Readonly<Record<DocumentStatus, string>> = {
  active: 'document.restore',
  archived: 'document.archive',
  trashed: 'document.trash',
}

export const registerLifecycle = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  now: () => Date,
): void => {
  // An editor's change of status, set on this document only: its children follow it (FR-B-09).
  app.put(
    '/api/documents/:id/status',
    {
      schema: {
        params: byId,
        body: statusChange,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const found = await documentAt(db, member, request.params.id)
      if (found === undefined) throw httpError(404, 'no such document')
      if (!found.rights.edit)
        throw httpError(403, 'only an editor changes the status of a document')
      // A template is not archived or trashed: it is deleted (FR-B-12, DELETE /api/templates/{id}).
      const kind = await db
        .selectFrom('documents')
        .select('template')
        .where('id', '=', request.params.id)
        .executeTakeFirst()
      if (kind?.template === 1) throw httpError(409, 'a template has no status')
      const to = request.body.status
      await withAudit(
        db,
        async (trx) =>
          trx
            .updateTable('documents')
            .set({ status: to, status_changed_at: now().toISOString() })
            .where('id', '=', request.params.id)
            .execute(),
        () => ({
          actor: { member: member.id },
          action: actions[to],
          target: { kind: 'document', id: request.params.id },
          outcome: 'done',
        }),
        now,
      )
      return reply.code(204).send(null)
    },
  )

  // Deleted for good, from the trash only (FR-B-08): the document and everything under it; their
  // permissions and links are deleted with them.
  app.delete(
    '/api/documents/:id',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      const found = await documentAt(db, member, request.params.id)
      if (found === undefined) throw httpError(404, 'no such document')
      if (!found.rights.edit) throw httpError(403, 'only an editor deletes a document')
      if (found.located.ownStatus !== 'trashed')
        throw httpError(409, 'only a document in the trash is deleted')
      await withAudit(
        db,
        async (trx) =>
          // One statement, so the links between parents and children are checked once all are gone.
          sql`with recursive below(id) as (
                select id from documents where id = ${request.params.id}
                union all
                select documents.id from documents join below on documents.parent_id = below.id
              )
              delete from documents where id in (select id from below)`.execute(trx),
        () => ({
          actor: { member: member.id },
          action: 'document.delete',
          target: { kind: 'document', id: request.params.id },
          outcome: 'done',
        }),
        now,
      )
      return reply.code(204).send(null)
    },
  )

  // The archived or the trashed documents a member may read: each one moved there, not those under it.
  app.get(
    '/api/documents',
    {
      schema: { querystring: statusQuery, response: { 200: statusList, default: errorResponse } },
    },
    async (request, _reply) => {
      const member = await authenticate(request)
      const rows = await db
        .selectFrom('documents')
        .select(['id', 'title', 'collection_id', 'status_changed_at'])
        .where('status', '=', request.query.status)
        .where('template', '=', 0)
        .orderBy('status_changed_at', 'desc')
        .execute()
      // The rule for all of them at once: two queries, whatever their number (placesOf).
      const places = await placesOf(
        db,
        rows.map((row) => row.id),
      )
      return {
        documents: rows
          .filter((row) => {
            const place = places.get(row.id)
            return place !== undefined && rightsAt(member, place).read
          })
          .map((row) => ({
            id: row.id,
            title: row.title,
            collectionId: row.collection_id,
            changedAt: row.status_changed_at,
          })),
      }
    },
  )
}
