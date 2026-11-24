// Personal collections for administrators and emergency access (interfaces.md `emergency`; FR-A-20, FR-A-18): listed
// with their owner, name and number of members with access, nothing more; opened only with a reason, read-only, for
// the configured time (`HOMELAB_EMERGENCY_MINUTES`); the start audited with its reason, the owner told. While it lasts
// the collection's share links are listed and may be revoked, audited and the owner told. Reading itself goes through
// the usual routes: the member's emergency access is a right of `access/rights.ts`, every document opened audited by
// `content`. A personal collection is also given to another member, archived and restored here, with a reason, nothing
// in it read (FR-B-17).
import { randomUUID } from 'node:crypto'
import {
  archivedChange,
  emergencyStart,
  emergencyWindow,
  newOwner,
  personalCollections,
} from '@homelab/contract/admin-emergency'
import { errorResponse } from '@homelab/contract/errors'
import { shareList } from '@homelab/contract/shares'
import type { FastifyRequest } from 'fastify'
import type { Kysely, Transaction } from 'kysely'
import { z } from 'zod'
import { collectionOf } from '../access/places.ts'
import { collectionRights } from '../access/rights.ts'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { Notifier } from '../content/notifications.ts'
import { storedGroups, type Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'

const byId = z.object({ id: z.string() })
const byShare = z.object({ id: z.string(), shareId: z.string() })

export const registerEmergency = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  notifier: Notifier,
  minutes: number,
  now: () => Date,
): void => {
  const admin = async (request: FastifyRequest) => {
    const member = await authenticate(request)
    if (!member.isAdmin) throw httpError(403, 'only an administrator uses emergency access')
    return member
  }
  const personal = async (id: string) => {
    const collection = await collectionOf(db, id)
    if (collection?.kind !== 'personal' || collection.ownerId === null)
      throw httpError(404, 'no such personal collection')
    return { ...collection, ownerId: collection.ownerId }
  }
  const windowOf = async (member: Member, collectionId: string) =>
    db
      .selectFrom('emergency_access')
      .select(['id', 'started_at', 'ends_at'])
      .where('member_id', '=', member.id)
      .where('collection_id', '=', collectionId)
      .where('ends_at', '>', now().toISOString())
      .orderBy('ends_at', 'desc')
      .executeTakeFirst()
  const inEmergency = async (member: Member, collectionId: string) => {
    if ((await windowOf(member, collectionId)) === undefined)
      throw httpError(403, 'only in emergency access to the collection')
  }

  app.get(
    '/api/admin/personal-collections',
    { schema: { response: { 200: personalCollections, default: errorResponse } } },
    async (request, _reply) => {
      const member = await admin(request)
      const rows = await db
        .selectFrom('collections')
        .innerJoin('members', 'members.id', 'collections.owner_id')
        .select([
          'collections.id',
          'collections.name',
          'members.id as owner',
          'members.display_name',
          'collections.archived_at',
        ])
        .where('collections.kind', '=', 'personal')
        .orderBy('collections.name')
        .execute()
      // ponytail: every member checked against every collection; a count in SQL when members run to thousands.
      const everyone = (await db.selectFrom('members').select(['id', 'groups']).execute()).map(
        (each) => ({ id: each.id, groups: storedGroups(each.groups), isAdmin: false }),
      )
      const collections = []
      for (const row of rows) {
        const collection = await personal(row.id)
        const window = await windowOf(member, row.id)
        collections.push({
          id: row.id,
          name: row.name,
          owner: { id: row.owner, name: row.display_name },
          members: everyone.filter((who) => collectionRights(who, collection).read).length,
          emergency:
            window === undefined ? null : { startedAt: window.started_at, endsAt: window.ends_at },
          archived: row.archived_at !== null,
        })
      }
      return { collections, minutes }
    },
  )

  app.post(
    '/api/admin/personal-collections/:id/emergency',
    {
      schema: {
        params: byId,
        body: emergencyStart,
        response: { 200: emergencyWindow, default: errorResponse },
      },
    },
    async (request, _reply) => {
      const member = await admin(request)
      const collection = await personal(request.params.id)
      const id = randomUUID()
      const startedAt = now()
      const window = {
        startedAt: startedAt.toISOString(),
        endsAt: new Date(startedAt.getTime() + minutes * 60_000).toISOString(),
      }
      await withAudit(
        db,
        async (trx) =>
          trx
            .insertInto('emergency_access')
            .values({
              id,
              collection_id: request.params.id,
              member_id: member.id,
              reason: request.body.reason,
              started_at: window.startedAt,
              ends_at: window.endsAt,
            })
            .execute(),
        () => ({
          actor: { member: member.id },
          action: 'emergency.start',
          target: { kind: 'emergency', id },
          outcome: 'done',
        }),
        now,
      )
      await notifier.send(
        'emergency-access',
        { kind: 'collection', id: request.params.id },
        member.id,
        request.body.reason,
        [collection.ownerId],
      )
      return window
    },
  )

  app.delete(
    '/api/admin/personal-collections/:id/emergency',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await admin(request)
      await personal(request.params.id)
      const window = await windowOf(member, request.params.id)
      if (window === undefined) throw httpError(404, 'no emergency access to end')
      await withAudit(
        db,
        async (trx) =>
          trx
            .updateTable('emergency_access')
            .set({ ends_at: now().toISOString() })
            .where('id', '=', window.id)
            .execute(),
        () => ({
          actor: { member: member.id },
          action: 'emergency.end',
          target: { kind: 'emergency', id: window.id },
          outcome: 'done',
        }),
        now,
      )
      return reply.code(204).send(null)
    },
  )

  // The collection's links, in a section of their own (FR-A-18, AC-A-18-4).
  app.get(
    '/api/admin/personal-collections/:id/shares',
    { schema: { params: byId, response: { 200: shareList, default: errorResponse } } },
    async (request, _reply) => {
      const member = await admin(request)
      await personal(request.params.id)
      await inEmergency(member, request.params.id)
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
        .where('documents.collection_id', '=', request.params.id)
        .where('shares.revoked_at', 'is', null)
        .orderBy('shares.created_at', 'desc')
        .execute()
      return {
        shares: rows.map((row) => ({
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

  // The one change emergency access allows (FR-A-18): a link revoked, audited, the owner told.
  app.delete(
    '/api/admin/personal-collections/:id/shares/:shareId',
    { schema: { params: byShare, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await admin(request)
      const collection = await personal(request.params.id)
      await inEmergency(member, request.params.id)
      const share = await db
        .selectFrom('shares')
        .innerJoin('documents', 'documents.id', 'shares.document_id')
        .select(['shares.document_id'])
        .where('shares.id', '=', request.params.shareId)
        .where('documents.collection_id', '=', request.params.id)
        .where('shares.revoked_at', 'is', null)
        .executeTakeFirst()
      if (share === undefined) throw httpError(404, 'no such link')
      await withAudit(
        db,
        async (trx) =>
          trx
            .updateTable('shares')
            .set({ revoked_at: now().toISOString() })
            .where('id', '=', request.params.shareId)
            .execute(),
        () => ({
          actor: { member: member.id },
          action: 'share.revoke',
          target: { kind: 'document', id: share.document_id },
          outcome: 'done',
        }),
        now,
      )
      await notifier.send(
        'emergency-revoke',
        { kind: 'collection', id: request.params.id },
        member.id,
        null,
        [collection.ownerId],
      )
      return reply.code(204).send(null)
    },
  )

  // A change by an administrator, with its reason, in one transaction with its audit entry (FR-B-17).
  const changed = async (
    member: Member,
    collectionId: string,
    action: 'give' | 'archive' | 'restore',
    reason: string,
    apply: (trx: Transaction<DB>) => Promise<unknown>,
  ) => {
    const id = randomUUID()
    await withAudit(
      db,
      async (trx) => {
        await trx
          .insertInto('collection_changes')
          .values({
            id,
            collection_id: collectionId,
            member_id: member.id,
            action,
            reason,
            at: now().toISOString(),
          })
          .execute()
        await apply(trx)
      },
      () => ({
        actor: { member: member.id },
        action: `collection.${action}`,
        target: { kind: 'collection-change', id },
        outcome: 'done',
      }),
      now,
    )
  }

  // Given to another member, never the administrator themselves; the owner and the new owner told (AC-B-17-1).
  app.post(
    '/api/admin/personal-collections/:id/owner',
    {
      schema: {
        params: byId,
        body: newOwner,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await admin(request)
      const collection = await personal(request.params.id)
      const { to, reason } = request.body
      if (to === member.id) throw httpError(400, 'an administrator never gives one to themselves')
      if (to === collection.ownerId) throw httpError(400, 'it is already theirs')
      const found = await db
        .selectFrom('members')
        .select('id')
        .where('id', '=', to)
        .executeTakeFirst()
      if (found === undefined) throw httpError(404, 'no such member')
      await changed(member, request.params.id, 'give', reason, async (trx) =>
        trx
          .updateTable('collections')
          .set({ owner_id: to })
          .where('id', '=', request.params.id)
          .execute(),
      )
      await notifier.send(
        'collection-given',
        { kind: 'collection', id: request.params.id },
        member.id,
        reason,
        [collection.ownerId, to],
      )
      return reply.code(204).send(null)
    },
  )

  // Archived, read-only for everyone and in no sidebar, or restored; the owner told (AC-B-17-2).
  app.put(
    '/api/admin/personal-collections/:id/archived',
    {
      schema: {
        params: byId,
        body: archivedChange,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await admin(request)
      const collection = await personal(request.params.id)
      const { archived, reason } = request.body
      if ((collection.archived === true) === archived)
        throw httpError(409, archived ? 'already archived' : 'not archived')
      await changed(
        member,
        request.params.id,
        archived ? 'archive' : 'restore',
        reason,
        async (trx) =>
          trx
            .updateTable('collections')
            .set({ archived_at: archived ? now().toISOString() : null })
            .where('id', '=', request.params.id)
            .execute(),
      )
      await notifier.send(
        archived ? 'collection-archived' : 'collection-restored',
        { kind: 'collection', id: request.params.id },
        member.id,
        reason,
        [collection.ownerId],
      )
      return reply.code(204).send(null)
    },
  )
}
