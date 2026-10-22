// A personal collection made shared (components.md `access`; FR-B-21): its owner, and only they, asks; with the
// approval on (the default) the administrators are told, see what each invitation would become and approve or
// decline it, a reason told to the owner; with it off, the owner's confirmation makes it shared at once and the
// administrators are told it was. Made shared in one audited transaction: shared, its owner its collection
// administrator, each accepted invitation and each group's the same role, a member's unanswered one dropped.
import { randomUUID } from 'node:crypto'
import type { Role } from '@homelab/contract/content'
import { errorResponse } from '@homelab/contract/errors'
import {
  decline,
  ownerRequest,
  sharingAnswer,
  sharingRequestList,
  type OwnerRequest,
  type SharingRequest,
} from '@homelab/contract/sharing-requests'
import type { FastifyRequest } from 'fastify'
import { sql, type Kysely } from 'kysely'
import { z } from 'zod'
import { sharingApproval } from '../admin/settings.ts'
import { collectionOf } from '../access/places.ts'
import { collectionRights } from '../access/rights.ts'
import { writeGrants } from '../access/roles.ts'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'
import type { Notifier } from './notifications.ts'

const byId = z.object({ id: z.string() })

type Becomes = SharingRequest['becomes'][number]

export const registerSharingRequests = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  adminGroup: string,
  now: () => Date,
  notifier: Pick<Notifier, 'send'>,
): void => {
  const administrators = async (): Promise<string[]> =>
    (
      await sql<{
        id: string
      }>`select distinct members.id as id from members, json_each(members.groups)
        where json_each.value = ${adminGroup}`.execute(db)
    ).rows.map((row) => row.id)

  // The collection's own, which only its owner asks about; 404 to whoever may not read it (FR-A-11).
  const owned = async (member: Member, collectionId: string) => {
    const collection = await collectionOf(db, collectionId)
    if (collection === undefined || !collectionRights(member, collection).read)
      throw httpError(404, 'no such collection')
    if (collection.kind === 'shared') throw httpError(409, 'the collection is shared already')
    if (collection.ownerId !== member.id)
      throw httpError(403, 'only its owner asks to make a collection shared')
    return collection
  }

  // What each invitation becomes: a group's, and a member's accepted one not left, the same role; any other
  // member's dropped.
  const invitationsOf = async (collectionId: string) =>
    db
      .selectFrom('invitations')
      .leftJoin('members', 'members.id', 'invitations.subject')
      .leftJoin('invitation_leaves', 'invitation_leaves.invitation_id', 'invitations.id')
      .select([
        'invitations.right',
        'invitations.subject_kind',
        'invitations.subject',
        'invitations.accepted_at',
        'members.display_name',
        'invitation_leaves.member_id as left_by',
      ])
      .where('invitations.collection_id', '=', collectionId)
      .orderBy('invitations.created_at')
      .execute()
  type Invitation = Awaited<ReturnType<typeof invitationsOf>>[number]
  const kept = (invitation: Invitation): boolean =>
    invitation.subject_kind === 'group' ||
    (invitation.accepted_at !== null && invitation.left_by === null)
  const roleOf = (invitation: Invitation): 'reader' | 'writer' =>
    invitation.right === 'edit' ? 'writer' : 'reader'
  const becomesOf = async (collectionId: string): Promise<Becomes[]> =>
    (await invitationsOf(collectionId)).map((invitation) => ({
      name:
        invitation.subject_kind === 'group'
          ? invitation.subject
          : (invitation.display_name ?? invitation.subject),
      group: invitation.subject_kind === 'group',
      role: kept(invitation) ? roleOf(invitation) : 'dropped',
    }))

  // Made shared: one transaction through the audit writer (AGENTS.md §12.1).
  // ponytail: a member who left a group's invitation keeps no exception once it is a role; permissions have no
  // per-member exception. Add one if a member who left must stay out after sharing.
  const share = async (
    collectionId: string,
    ownerId: string,
    by: string,
    // The request it answers, written in the same transaction.
    also: (trx: Kysely<DB>) => Promise<void> = async () => Promise.resolve(),
  ): Promise<void> => {
    const roles: Role[] = [
      { right: 'admin', subject: { kind: 'member', id: ownerId } },
      ...(await invitationsOf(collectionId)).filter(kept).map((invitation): Role => ({
        right: invitation.right === 'edit' ? 'edit' : 'read',
        subject:
          invitation.subject_kind === 'group'
            ? { kind: 'group', name: invitation.subject }
            : { kind: 'member', id: invitation.subject },
      })),
    ]
    await withAudit(
      db,
      async (trx) => {
        await trx
          .updateTable('collections')
          .set({ kind: 'shared', owner_id: null })
          .where('id', '=', collectionId)
          .execute()
        await writeGrants(trx, collectionId, null, roles)
        await trx.deleteFrom('invitations').where('collection_id', '=', collectionId).execute()
        await also(trx)
      },
      () => ({
        actor: { member: by },
        action: 'collection.shared',
        target: { kind: 'collection', id: collectionId },
        outcome: 'done',
      }),
      now,
    )
  }

  app.post(
    '/api/collections/:id/sharing-request',
    { schema: { params: byId, response: { 200: sharingAnswer, default: errorResponse } } },
    async (request, _reply) => {
      const member = await authenticate(request)
      const collectionId = request.params.id
      await owned(member, collectionId)
      const about = { kind: 'collection' as const, id: collectionId }
      if (!(await sharingApproval(db))) {
        await share(collectionId, member.id, member.id)
        await notifier.send('sharing-done', about, member.id, null, await administrators())
        return { state: 'shared' as const }
      }
      const open = await db
        .selectFrom('sharing_requests')
        .select('id')
        .where('collection_id', '=', collectionId)
        .where('answered_at', 'is', null)
        .executeTakeFirst()
      if (open === undefined) {
        await db
          .insertInto('sharing_requests')
          .values({
            id: randomUUID(),
            collection_id: collectionId,
            created_at: now().toISOString(),
            answered_at: null,
            answered_by: null,
            approved: null,
            reason: null,
          })
          .execute()
        await notifier.send('sharing-request', about, member.id, null, await administrators())
      }
      return { state: 'waiting' as const }
    },
  )

  app.get(
    '/api/collections/:id/sharing-request',
    { schema: { params: byId, response: { 200: ownerRequest, default: errorResponse } } },
    async (request, _reply): Promise<OwnerRequest> => {
      const member = await authenticate(request)
      await owned(member, request.params.id)
      const last = await db
        .selectFrom('sharing_requests')
        .leftJoin('members', 'members.id', 'sharing_requests.answered_by')
        .select([
          'sharing_requests.created_at',
          'sharing_requests.answered_at',
          'sharing_requests.reason',
          'members.display_name',
        ])
        .where('sharing_requests.collection_id', '=', request.params.id)
        .orderBy('sharing_requests.created_at', 'desc')
        .orderBy(sql`sharing_requests.rowid`, 'desc')
        .executeTakeFirst()
      if (last === undefined) return { state: 'none' }
      if (last.answered_at === null) return { state: 'waiting', askedAt: last.created_at }
      return {
        state: 'declined',
        by: last.display_name ?? '',
        reason: last.reason,
        answeredAt: last.answered_at,
      }
    },
  )

  const administrator = async (request: FastifyRequest): Promise<Member> => {
    const member = await authenticate(request)
    if (!member.isAdmin) throw httpError(403, 'only an administrator answers these requests')
    return member
  }

  app.get(
    '/api/admin/sharing-requests',
    { schema: { response: { 200: sharingRequestList, default: errorResponse } } },
    async (request, _reply) => {
      await administrator(request)
      const open = await db
        .selectFrom('sharing_requests')
        .innerJoin('collections', 'collections.id', 'sharing_requests.collection_id')
        .leftJoin('members', 'members.id', 'collections.owner_id')
        .select([
          'sharing_requests.id',
          'sharing_requests.collection_id',
          'sharing_requests.created_at',
          'collections.name',
          'members.display_name',
        ])
        .where('sharing_requests.answered_at', 'is', null)
        .orderBy('sharing_requests.created_at')
        .execute()
      const requests: SharingRequest[] = []
      for (const each of open)
        requests.push({
          id: each.id,
          collection: each.name,
          owner: each.display_name ?? '',
          askedAt: each.created_at,
          becomes: await becomesOf(each.collection_id),
        })
      return { requests }
    },
  )

  // A request waiting for an answer, with its collection's owner; 409 once answered.
  const waiting = async (requestId: string) => {
    const found = await db
      .selectFrom('sharing_requests')
      .innerJoin('collections', 'collections.id', 'sharing_requests.collection_id')
      .select([
        'sharing_requests.id',
        'sharing_requests.collection_id',
        'sharing_requests.answered_at',
        'collections.owner_id',
      ])
      .where('sharing_requests.id', '=', requestId)
      .executeTakeFirst()
    if (found === undefined) throw httpError(404, 'no such request')
    if (found.answered_at !== null || found.owner_id === null)
      throw httpError(409, 'the request is answered already')
    return { ...found, owner_id: found.owner_id }
  }

  const answered = async (
    executor: Kysely<DB>,
    requestId: string,
    by: string,
    approved: boolean,
    reason: string | null,
  ): Promise<void> => {
    await executor
      .updateTable('sharing_requests')
      .set({
        answered_at: now().toISOString(),
        answered_by: by,
        approved: approved ? 1 : 0,
        reason,
      })
      .where('id', '=', requestId)
      .execute()
  }

  app.post(
    '/api/admin/sharing-requests/:id/approve',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await administrator(request)
      const found = await waiting(request.params.id)
      await share(found.collection_id, found.owner_id, member.id, async (trx) =>
        answered(trx, found.id, member.id, true, null),
      )
      await notifier.send(
        'sharing-approved',
        { kind: 'collection', id: found.collection_id },
        member.id,
        null,
        [found.owner_id],
      )
      return reply.code(204).send(null)
    },
  )

  app.post(
    '/api/admin/sharing-requests/:id/decline',
    {
      schema: { params: byId, body: decline, response: { 204: z.null(), default: errorResponse } },
    },
    async (request, reply) => {
      const member = await administrator(request)
      const found = await waiting(request.params.id)
      const reason =
        request.body.reason === undefined || request.body.reason === '' ? null : request.body.reason
      await withAudit(
        db,
        async (trx) => answered(trx, found.id, member.id, false, reason),
        () => ({
          actor: { member: member.id },
          action: 'collection.sharing-declined',
          target: { kind: 'collection', id: found.collection_id },
          outcome: 'done',
        }),
        now,
      )
      await notifier.send(
        'sharing-declined',
        { kind: 'collection', id: found.collection_id },
        member.id,
        reason,
        [found.owner_id],
      )
      return reply.code(204).send(null)
    },
  )
}
