// Invitations to a personal collection: its owner invites members or groups, a member accepts or
// declines, anyone given it may leave, and the owner withdraws at any time (FR-A-19).
import { randomUUID } from 'node:crypto'
import {
  created,
  invitationViews,
  newInvitation,
  pendingInvitations,
} from '@homelab/contract/content'
import { errorResponse } from '@homelab/contract/errors'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import { z } from 'zod'
import { httpError, type App } from '../app.ts'
import { withAudit, type AuditEntry } from '../audit/audit.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'
import type { AccessChanged } from '../content/access-requests.ts'
import { administered, checkedRoles, readable } from './roles.ts'

const byId = z.object({ id: z.string() })

export const registerInvitations = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  now: () => Date,
  // Who may now read what they asked for is told (FR-A-14).
  accessChanged: AccessChanged,
): void => {
  const audited = async (
    member: Member,
    action: string,
    target: AuditEntry['target'],
    change: Parameters<typeof withAudit>[1],
  ) =>
    withAudit(
      db,
      change,
      () => ({ actor: { member: member.id }, action, target, outcome: 'done' }),
      now,
    )

  // An invitation addressed to this member by name, else 404.
  const mine = async (member: Member, id: string) => {
    const row = await db
      .selectFrom('invitations')
      .select(['id', 'collection_id', 'accepted_at'])
      .where('id', '=', id)
      .where('subject_kind', '=', 'member')
      .where('subject', '=', member.id)
      .executeTakeFirst()
    if (row === undefined) throw httpError(404, 'no such invitation')
    return row
  }

  app.post(
    '/api/collections/:id/invitations',
    {
      schema: {
        params: byId,
        body: newInvitation,
        response: { 201: created, default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const collection = await administered(db, member, request.params.id)
      if (collection.kind !== 'personal') {
        throw httpError(400, 'a shared collection has roles, not invitations')
      }
      const { right, subject } = request.body
      await checkedRoles(db, [{ right, subject }])
      const named = subject.kind === 'group' ? subject.name : subject.id
      const existing = await db
        .selectFrom('invitations')
        .select('id')
        .where('collection_id', '=', request.params.id)
        .where('subject_kind', '=', subject.kind)
        .where('subject', '=', named)
        .executeTakeFirst()
      if (existing !== undefined) throw httpError(409, 'already invited')
      const id = randomUUID()
      await audited(
        member,
        'invitation.create',
        { kind: 'collection', id: request.params.id },
        async (trx) =>
          trx
            .insertInto('invitations')
            .values({
              id,
              collection_id: request.params.id,
              right,
              subject_kind: subject.kind,
              subject: named,
              accepted_at: null,
              created_at: now().toISOString(),
            })
            .execute(),
      )
      return reply.code(201).send({ id })
    },
  )

  // Whoever reads the collection sees who was invited, as with roles (owner, 2026-10-07).
  app.get(
    '/api/collections/:id/invitations',
    { schema: { params: byId, response: { 200: invitationViews, default: errorResponse } } },
    async (request, _reply) => {
      const member = await authenticate(request)
      await readable(db, member, request.params.id)
      const rows = await db
        .selectFrom('invitations')
        .leftJoin('members', (join) =>
          join
            .onRef('members.id', '=', 'invitations.subject')
            .on('invitations.subject_kind', '=', 'member'),
        )
        .select([
          'invitations.id',
          'invitations.right',
          'invitations.subject_kind',
          'invitations.subject',
          'invitations.accepted_at',
          'members.display_name',
        ])
        .where('invitations.collection_id', '=', request.params.id)
        .orderBy('invitations.created_at')
        .execute()
      return {
        invitations: rows.map((row) => ({
          id: row.id,
          right: row.right === 'edit' ? ('edit' as const) : ('read' as const),
          subject:
            row.subject_kind === 'group'
              ? { kind: 'group' as const, name: row.subject }
              : { kind: 'member' as const, id: row.subject, name: row.display_name ?? row.subject },
          accepted: row.subject_kind === 'group' || row.accepted_at !== null,
        })),
      }
    },
  )

  app.delete(
    '/api/invitations/:id',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      const row = await db
        .selectFrom('invitations')
        .select('collection_id')
        .where('id', '=', request.params.id)
        .executeTakeFirst()
      if (row === undefined) throw httpError(404, 'no such invitation')
      await administered(db, member, row.collection_id)
      await audited(
        member,
        'invitation.withdraw',
        { kind: 'collection', id: row.collection_id },
        async (trx) => trx.deleteFrom('invitations').where('id', '=', request.params.id).execute(),
      )
      return reply.code(204).send(null)
    },
  )

  app.get(
    '/api/invitations',
    { schema: { response: { 200: pendingInvitations, default: errorResponse } } },
    async (request, _reply) => {
      const member = await authenticate(request)
      const rows = await db
        .selectFrom('invitations')
        .innerJoin('collections', 'collections.id', 'invitations.collection_id')
        .leftJoin('members', 'members.id', 'collections.owner_id')
        .select([
          'invitations.id',
          'invitations.right',
          'collections.id as collection_id',
          'collections.name',
          'members.display_name',
        ])
        .where('invitations.subject_kind', '=', 'member')
        .where('invitations.subject', '=', member.id)
        .where('invitations.accepted_at', 'is', null)
        .orderBy('invitations.created_at')
        .execute()
      return {
        invitations: rows.map((row) => ({
          id: row.id,
          collection: { id: row.collection_id, name: row.name },
          from: row.display_name ?? '',
          right: row.right === 'edit' ? ('edit' as const) : ('read' as const),
        })),
      }
    },
  )

  app.post(
    '/api/invitations/:id/accept',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      const invitation = await mine(member, request.params.id)
      await audited(
        member,
        'invitation.accept',
        { kind: 'collection', id: invitation.collection_id },
        async (trx) =>
          trx
            .updateTable('invitations')
            .set({ accepted_at: now().toISOString() })
            .where('id', '=', invitation.id)
            .execute(),
      )
      // Access given by the collection's owner, who invited them.
      const owner = await db
        .selectFrom('collections')
        .select('owner_id')
        .where('id', '=', invitation.collection_id)
        .executeTakeFirst()
      await accessChanged(invitation.collection_id, owner?.owner_id ?? member.id)
      return reply.code(204).send(null)
    },
  )

  app.post(
    '/api/invitations/:id/decline',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      const invitation = await mine(member, request.params.id)
      await audited(
        member,
        'invitation.decline',
        { kind: 'collection', id: invitation.collection_id },
        async (trx) => trx.deleteFrom('invitations').where('id', '=', invitation.id).execute(),
      )
      return reply.code(204).send(null)
    },
  )

  // Leaves every invitation that gives this member the collection; the owner cannot leave their own.
  app.post(
    '/api/collections/:id/leave',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      const { collection } = await readable(db, member, request.params.id)
      if (collection.kind !== 'personal' || collection.ownerId === member.id) {
        throw httpError(400, 'only a personal collection one was given can be left')
      }
      const given = await db
        .selectFrom('invitations')
        .select('id')
        .where('collection_id', '=', request.params.id)
        .where((w) =>
          w.or([
            w.and([w('subject_kind', '=', 'member'), w('subject', '=', member.id)]),
            ...(member.groups.length === 0
              ? []
              : [w.and([w('subject_kind', '=', 'group'), w('subject', 'in', member.groups)])]),
          ]),
        )
        .execute()
      const at = now().toISOString()
      await audited(
        member,
        'collection.leave',
        { kind: 'collection', id: request.params.id },
        async (trx) =>
          trx
            .insertInto('invitation_leaves')
            .values(given.map(({ id }) => ({ invitation_id: id, member_id: member.id, at })))
            .onConflict((conflict) => conflict.doNothing())
            .execute(),
      )
      return reply.code(204).send(null)
    },
  )
}
