// Access requests (components.md `access`; FR-A-14): a member asks for a document they may not read, with a note
// of at most 200 characters kept. The answer is the same whether the document exists, is readable or not, and
// whether it was asked before (FR-A-11): only a real, unreadable, not yet asked one is recorded, and its
// administrators told, or a personal collection's owner, who alone may give access there. When a change to a
// collection's roles, a document's permissions or an invitation lets a member read what they asked for, their
// request is closed and they are told.
import { randomUUID } from 'node:crypto'
import { accessRequest } from '@homelab/contract/notifications'
import { errorResponse } from '@homelab/contract/errors'
import type { FastifyRequest } from 'fastify'
import { sql, type Kysely } from 'kysely'
import { z } from 'zod'
import { placeOf, placesOf } from '../access/places.ts'
import { rightsAt } from '../access/rights.ts'
import type { App } from '../app.ts'
import { storedGroups, type Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'
import type { Notifier } from './notifications.ts'

const byId = z.object({ id: z.string() })
const noteLimit = 200

// After a change to who may read a collection's documents: closes what it answered.
export type AccessChanged = (collectionId: string, actor: string) => Promise<void>

export const registerAccessRequests = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  adminGroup: string,
  now: () => Date,
  notifier: Pick<Notifier, 'send'>,
): AccessChanged => {
  const whoIs = async (memberId: string) => {
    const member = await db
      .selectFrom('members')
      .select(['id', 'groups'])
      .where('id', '=', memberId)
      .executeTakeFirst()
    if (member === undefined) return undefined
    const groups = storedGroups(member.groups)
    return { id: member.id, groups, isAdmin: groups.includes(adminGroup) }
  }

  app.post(
    '/api/documents/:id/access-requests',
    {
      schema: {
        params: byId,
        body: accessRequest,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const documentId = request.params.id
      const place = await placeOf(db, documentId)
      const open = await db
        .selectFrom('access_requests')
        .select('id')
        .where('member_id', '=', member.id)
        .where('document_id', '=', documentId)
        .where('closed_at', 'is', null)
        .executeTakeFirst()
      // Nothing to ask for one that does not exist, one already readable, or one already asked.
      if (place === undefined || rightsAt(member, place).read || open !== undefined)
        return reply.code(204).send(null)
      const note = request.body.note?.trim().slice(0, noteLimit) ?? ''
      await db
        .insertInto('access_requests')
        .values({
          id: randomUUID(),
          member_id: member.id,
          document_id: documentId,
          note: note === '' ? null : note,
          created_at: now().toISOString(),
          closed_at: null,
        })
        .execute()
      const askedOf =
        place.collection.kind === 'personal'
          ? place.collection.ownerId === null
            ? []
            : [place.collection.ownerId]
          : (
              await sql<{
                id: string
              }>`select distinct members.id as id from members, json_each(members.groups)
                where json_each.value = ${adminGroup}`.execute(db)
            ).rows.map((row) => row.id)
      await notifier.send(
        'access-request',
        documentId,
        member.id,
        note === '' ? null : note,
        askedOf,
      )
      return reply.code(204).send(null)
    },
  )

  return async (collectionId, actor) => {
    const open = await db
      .selectFrom('access_requests')
      .innerJoin('documents', 'documents.id', 'access_requests.document_id')
      .select(['access_requests.id', 'access_requests.member_id', 'access_requests.document_id'])
      .where('documents.collection_id', '=', collectionId)
      .where('access_requests.closed_at', 'is', null)
      .execute()
    if (open.length === 0) return
    const places = await placesOf(
      db,
      open.map((each) => each.document_id),
    )
    for (const each of open) {
      const who = await whoIs(each.member_id)
      const place = places.get(each.document_id)
      if (who === undefined || place === undefined || !rightsAt(who, place).read) continue
      await db
        .updateTable('access_requests')
        .set({ closed_at: now().toISOString() })
        .where('id', '=', each.id)
        .execute()
      await notifier.send('access-granted', each.document_id, actor, null, [each.member_id])
    }
  }
}
