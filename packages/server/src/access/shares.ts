// Public share links (components.md `access`; FR-A-15 to FR-A-18): one live link per document, made by
// whoever may edit it, opened without a session, revoked by its editors, the collection's administrators
// or the system's (for shared collections). The token is a secret: never audited or logged (NFR-014).
import { randomBytes, randomUUID } from 'node:crypto'
import { errorResponse } from '@homelab/contract/errors'
import { documentShare, shareLink, shareList, sharedDocument } from '@homelab/contract/shares'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import { z } from 'zod'
import { contentOf } from '../content/document-content.ts'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { Config } from '../config/config.ts'
import type { Member } from '../identity/identity.ts'
import type { LiveContent } from '../realtime/realtime.ts'
import type { DB } from '../storage/database-types.ts'
import { collectionOf, documentAt, placeOf } from './places.ts'
import { collectionRights } from './rights.ts'

const byId = z.object({ id: z.string() })
const byToken = z.object({ token: z.string().max(100) })

// 192 random bits, at least the 160 NFR-014 asks for, written for an address.
const newToken = (): string => randomBytes(24).toString('base64url')

// Whether a member administers a collection: its administrators, or the system's for a shared one.
const administers = async (db: Kysely<DB>, member: Member, collectionId: string) => {
  const place = await collectionOf(db, collectionId)
  return place !== undefined && collectionRights(member, place).administer
}

export const registerShares = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  config: Config,
  now: () => Date,
  liveContent: LiveContent,
): void => {
  // The document's live link, made the first time it is asked for (FR-A-15).
  app.post(
    '/api/documents/:id/share',
    { schema: { params: byId, response: { 200: shareLink, default: errorResponse } } },
    async (request, _reply) => {
      const member = await authenticate(request)
      const found = await documentAt(db, member, request.params.id)
      if (found === undefined) throw httpError(404, 'no such document')
      if (!found.rights.edit) throw httpError(403, 'only an editor shares a document')
      const live = async () =>
        db
          .selectFrom('shares')
          .select(['id', 'token', 'created_at', 'views'])
          .where('document_id', '=', request.params.id)
          .where('revoked_at', 'is', null)
          .executeTakeFirst()
      const existing = await live()
      if (existing === undefined) {
        const id = randomUUID()
        await withAudit(
          db,
          async (trx) =>
            trx
              .insertInto('shares')
              .values({
                id,
                document_id: request.params.id,
                token: newToken(),
                created_by: member.id,
                created_at: now().toISOString(),
              })
              .execute(),
          () => ({
            actor: { member: member.id },
            action: 'share.create',
            target: { kind: 'document', id: request.params.id },
            outcome: 'done',
          }),
          now,
        )
      }
      const row = await live()
      if (row === undefined) throw httpError(500, 'the link was not kept')
      return { id: row.id, token: row.token, createdAt: row.created_at, views: row.views }
    },
  )

  // The document's live link, or none, without making one (FR-A-15).
  app.get(
    '/api/documents/:id/share',
    { schema: { params: byId, response: { 200: documentShare, default: errorResponse } } },
    async (request, _reply) => {
      const member = await authenticate(request)
      const found = await documentAt(db, member, request.params.id)
      if (found === undefined) throw httpError(404, 'no such document')
      if (!found.rights.edit) throw httpError(403, 'only an editor sees a document’s link')
      const row = await db
        .selectFrom('shares')
        .select(['id', 'token', 'created_at', 'views'])
        .where('document_id', '=', request.params.id)
        .where('revoked_at', 'is', null)
        .executeTakeFirst()
      return {
        link:
          row === undefined
            ? null
            : { id: row.id, token: row.token, createdAt: row.created_at, views: row.views },
      }
    },
  )

  // The links a member may see (FR-A-18): theirs, those of the collections they administer, which for an
  // administrator is every shared collection.
  app.get(
    '/api/shares',
    { schema: { response: { 200: shareList, default: errorResponse } } },
    async (request, _reply) => {
      const member = await authenticate(request)
      const rows = await db
        .selectFrom('shares')
        .innerJoin('documents', 'documents.id', 'shares.document_id')
        .select([
          'shares.id',
          'shares.document_id',
          'documents.title',
          'documents.collection_id',
          'shares.created_by',
          'shares.created_at',
          'shares.views',
        ])
        .where('shares.revoked_at', 'is', null)
        .orderBy('shares.created_at', 'desc')
        .execute()
      // ponytail: one query per collection with links; a join on the rule's data when links run to thousands.
      const collections = [...new Set(rows.map((row) => row.collection_id))]
      const administered = new Set<string>()
      for (const id of collections) if (await administers(db, member, id)) administered.add(id)
      return {
        shares: rows
          .filter((row) => row.created_by === member.id || administered.has(row.collection_id))
          .map((row) => ({
            id: row.id,
            documentId: row.document_id,
            documentTitle: row.title,
            collectionId: row.collection_id,
            createdBy: row.created_by,
            createdAt: row.created_at,
            views: row.views,
          })),
      }
    },
  )

  // Revoked by an editor of the document, or an administrator of its collection (FR-A-17); a link to a
  // document the member may not read does not exist for them.
  app.delete(
    '/api/shares/:id',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      const share = await db
        .selectFrom('shares')
        .select(['document_id'])
        .where('id', '=', request.params.id)
        .where('revoked_at', 'is', null)
        .executeTakeFirst()
      const found =
        share === undefined ? undefined : await documentAt(db, member, share.document_id)
      if (share === undefined || found === undefined) throw httpError(404, 'no such link')
      if (!found.rights.edit && !(await administers(db, member, found.located.collectionId)))
        throw httpError(403, 'only an editor or an administrator revokes a link')
      await withAudit(
        db,
        async (trx) =>
          trx
            .updateTable('shares')
            .set({ revoked_at: now().toISOString() })
            .where('id', '=', request.params.id)
            .execute(),
        () => ({
          actor: { member: member.id },
          action: 'share.revoke',
          target: { kind: 'document', id: share.document_id },
          outcome: 'done',
        }),
        now,
      )
      return reply.code(204).send(null)
    },
  )

  // What a link shows, to anyone, without a session: the title and the content (FR-A-16); a revoked or
  // unknown link says only that the share no longer exists (FR-A-17). Rate limited per address (NFR-012).
  app.get(
    '/api/public/shares/:token',
    {
      config: { rateLimit: { max: config.shareLimit, timeWindow: 60_000 } },
      schema: { params: byToken, response: { 200: sharedDocument, default: errorResponse } },
    },
    async (request, _reply) => {
      const shown = await db
        .selectFrom('shares')
        .innerJoin('documents', 'documents.id', 'shares.document_id')
        .select([
          'shares.id',
          'shares.document_id',
          'documents.title',
          'documents.body',
          'documents.content',
        ])
        // An archived collection's links stop working, until it is restored (FR-B-17).
        .innerJoin('collections', 'collections.id', 'documents.collection_id')
        .where('collections.archived_at', 'is', null)
        .where('shares.token', '=', request.params.token)
        .where('shares.revoked_at', 'is', null)
        .executeTakeFirst()
      // A document in the trash, itself or under a trashed one, is hidden everywhere (FR-B-07).
      const trashed =
        shown !== undefined && (await placeOf(db, shown.document_id))?.status === 'trashed'
      if (shown === undefined || trashed) throw httpError(404, 'no such share', 'share_gone')
      await db
        .updateTable('shares')
        .set((eb) => ({ views: eb('views', '+', 1) }))
        .where('id', '=', shown.id)
        .execute()
      return {
        title: shown.title,
        body: shown.body,
        content: contentOf({ ...shown, id: shown.document_id }, liveContent),
      }
    },
  )
}
