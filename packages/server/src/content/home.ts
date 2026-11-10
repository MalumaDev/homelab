// A member's home (components.md `together`; FR-E-12, FR-E-13): their pins, the documents they viewed most
// recently and those they created most recently, each left out once they may no longer read it, a trashed one
// or a template too; by the same rule, the documents linking to one (FR-F-14). A view is recorded when a member
// reads a document's page; the newest 50 are kept.
import { errorResponse } from '@homelab/contract/errors'
import { home as homeView, linkedFrom, pin, type HomeDocument } from '@homelab/contract/home'
import type { FastifyRequest } from 'fastify'
import { sql, type Kysely } from 'kysely'
import { z } from 'zod'
import { documentAt, placesOf } from '../access/places.ts'
import { rightsAt } from '../access/rights.ts'
import { httpError, type App } from '../app.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'
import { iconOf } from './icons.ts'

const byId = z.object({ id: z.string() })
const shown = 30
const keptViews = 50

// Tells the home that a member read a document's page.
export type Viewed = (memberId: string, documentId: string) => Promise<void>

export const registerHome = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  now: () => Date,
): Viewed => {
  // The documents among `ids` the member may read, in the order given, at most `limit`.
  const readable = async (
    member: Member,
    ids: readonly string[],
    limit: number,
  ): Promise<HomeDocument[]> => {
    const places = await placesOf(db, ids)
    const rows = await db
      .selectFrom('documents')
      .innerJoin('collections', 'collections.id', 'documents.collection_id')
      .select([
        'documents.id',
        'documents.title',
        'documents.icon',
        'documents.template',
        'collections.id as collection_id',
        'collections.name as collection_name',
      ])
      .where('documents.id', 'in', ids.length === 0 ? [''] : [...ids])
      .execute()
    const byIds = new Map(rows.map((row) => [row.id, row]))
    return ids
      .flatMap((id) => {
        const row = byIds.get(id)
        const place = places.get(id)
        return row === undefined ||
          place === undefined ||
          row.template === 1 ||
          place.status === 'trashed' ||
          !rightsAt(member, place).read
          ? []
          : [
              {
                id,
                title: row.title,
                icon: iconOf(row.icon),
                collection: { id: row.collection_id, name: row.collection_name },
              },
            ]
      })
      .slice(0, limit)
  }

  app.get(
    '/api/home',
    { schema: { response: { 200: homeView, default: errorResponse } } },
    async (request, _reply) => {
      const member = await authenticate(request)
      const ids = async (table: 'pins' | 'recent_views') =>
        (
          await db
            .selectFrom(table)
            .select('document_id')
            .where('member_id', '=', member.id)
            .orderBy('at', 'desc')
            .orderBy(sql`rowid`, 'desc')
            .execute()
        ).map((row) => row.document_id)
      // The newest first; a few more than shown, for those left out.
      const created = await db
        .selectFrom('documents')
        .select('id')
        .where('created_by', '=', member.id)
        .orderBy('created_at', 'desc')
        .orderBy(sql`rowid`, 'desc')
        .limit(keptViews)
        .execute()
      return {
        pinned: await readable(member, await ids('pins'), Number.MAX_SAFE_INTEGER),
        recent: await readable(member, await ids('recent_views'), shown),
        created: await readable(
          member,
          created.map((row) => row.id),
          shown,
        ),
      }
    },
  )

  // Pinning a document one may read (FR-E-12); any other is answered as not there (FR-A-11).
  const located = async (request: FastifyRequest, documentId: string): Promise<Member> => {
    const member = await authenticate(request)
    if ((await documentAt(db, member, documentId)) === undefined)
      throw httpError(404, 'no such document')
    return member
  }

  app.get(
    '/api/documents/:id/pin',
    { schema: { params: byId, response: { 200: pin, default: errorResponse } } },
    async (request, _reply) => {
      const member = await located(request, request.params.id)
      const found = await db
        .selectFrom('pins')
        .select('member_id')
        .where('member_id', '=', member.id)
        .where('document_id', '=', request.params.id)
        .executeTakeFirst()
      return { pinned: found !== undefined }
    },
  )

  app.put(
    '/api/documents/:id/pin',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await located(request, request.params.id)
      await db
        .insertInto('pins')
        .values({ member_id: member.id, document_id: request.params.id, at: now().toISOString() })
        .onConflict((conflict) => conflict.doNothing())
        .execute()
      return reply.code(204).send(null)
    },
  )

  app.delete(
    '/api/documents/:id/pin',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await located(request, request.params.id)
      await db
        .deleteFrom('pins')
        .where('member_id', '=', member.id)
        .where('document_id', '=', request.params.id)
        .execute()
      return reply.code(204).send(null)
    },
  )

  // The documents linking to one the member may read, those they may read too, by title (FR-F-14, AC-F-14-1).
  app.get(
    '/api/documents/:id/links',
    { schema: { params: byId, response: { 200: linkedFrom, default: errorResponse } } },
    async (request, _reply) => {
      const member = await located(request, request.params.id)
      const from = await db
        .selectFrom('document_links')
        .select('from_id')
        .where('to_id', '=', request.params.id)
        .where('from_id', '!=', request.params.id)
        .execute()
      const documents = await readable(
        member,
        from.map((row) => row.from_id),
        Number.MAX_SAFE_INTEGER,
      )
      return { documents: documents.toSorted((a, b) => a.title.localeCompare(b.title)) }
    },
  )

  // A view moved to the top: the row written again, so that it is the newest; the oldest past 50 gone.
  return async (memberId, documentId) => {
    await db.transaction().execute(async (trx) => {
      await trx
        .deleteFrom('recent_views')
        .where('member_id', '=', memberId)
        .where('document_id', '=', documentId)
        .execute()
      await trx
        .insertInto('recent_views')
        .values({ member_id: memberId, document_id: documentId, at: now().toISOString() })
        .execute()
      await sql`delete from recent_views where member_id = ${memberId} and rowid not in
        (select rowid from recent_views where member_id = ${memberId}
          order by at desc, rowid desc limit ${keptViews})`.execute(trx)
    })
  }
}
