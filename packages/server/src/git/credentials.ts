// Members' own git credentials (components.md `git`; FR-G-18, FR-G-04; decision-28 point 7): an HTTPS token or an
// SSH key, named, sealed with the data directory's key and never returned, not to its owner nor to an
// administrator. Only its owner uses one, renames, shares or deletes it, unless they shared it with members or
// groups, who may then choose it for a binding. Each change audited, never its value.
import { randomUUID } from 'node:crypto'
import {
  credentialList,
  credentialRename,
  credentialSharing,
  newCredential,
  type Credential,
} from '@homelab/contract/credentials'
import { errorResponse } from '@homelab/contract/errors'
import type { FastifyRequest } from 'fastify'
import type { Kysely, Transaction } from 'kysely'
import { z } from 'zod'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'
import { seal } from './sealed.ts'

const byId = z.object({ id: z.string().max(100) })

// The credentials a member may use: their own and those shared with them or a group of theirs.
export const usableCredentials = (db: Kysely<DB>, member: Member) =>
  db
    .selectFrom('git_credentials')
    .innerJoin('members', 'members.id', 'git_credentials.owner_id')
    .select([
      'git_credentials.id',
      'git_credentials.name',
      'git_credentials.kind',
      'git_credentials.user_name',
      'git_credentials.owner_id',
      'git_credentials.created_at',
      'members.display_name as owner_name',
    ])
    .where((where) =>
      where.or([
        where('git_credentials.owner_id', '=', member.id),
        where.exists(
          where
            .selectFrom('git_credential_shares')
            .select('credential_id')
            .whereRef('credential_id', '=', 'git_credentials.id')
            .where((share) =>
              share.or([
                share.and([share('subject_kind', '=', 'member'), share('subject', '=', member.id)]),
                ...(member.groups.length === 0
                  ? []
                  : [
                      share.and([
                        share('subject_kind', '=', 'group'),
                        share('subject', 'in', member.groups),
                      ]),
                    ]),
              ]),
            ),
        ),
      ]),
    )

export const registerCredentials = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  key: Buffer,
  now: () => Date,
): void => {
  // The credential, when the member owns it; one they may not see does not exist for them.
  const owned = async (member: Member, id: string) => {
    const found = await usableCredentials(db, member)
      .where('git_credentials.id', '=', id)
      .executeTakeFirst()
    if (found === undefined) throw httpError(404, 'no such credential')
    if (found.owner_id !== member.id) throw httpError(403, 'only its owner changes a credential')
    return found
  }
  const audited = async (
    member: Member,
    id: string,
    action: string,
    change: (trx: Transaction<DB>) => Promise<unknown>,
  ) =>
    withAudit(
      db,
      change,
      () => ({
        actor: { member: member.id },
        action,
        target: { kind: 'credential', id },
        outcome: 'done',
      }),
      now,
    )

  app.get(
    '/api/credentials',
    { schema: { response: { 200: credentialList, default: errorResponse } } },
    async (request, _reply) => {
      const member = await authenticate(request)
      const rows = await usableCredentials(db, member).orderBy('git_credentials.name').execute()
      const ownIds = ['', ...rows.filter((row) => row.owner_id === member.id).map((row) => row.id)]
      // `''` keeps the lists from being empty, which SQL does not take.
      const shares = await db
        .selectFrom('git_credential_shares')
        .leftJoin('members', (join) =>
          join
            .onRef('members.id', '=', 'git_credential_shares.subject')
            .on('git_credential_shares.subject_kind', '=', 'member'),
        )
        .select([
          'git_credential_shares.credential_id',
          'git_credential_shares.subject_kind',
          'git_credential_shares.subject',
          'members.display_name',
        ])
        .where('git_credential_shares.credential_id', 'in', ownIds)
        .orderBy('git_credential_shares.subject')
        .execute()
      const uses = await db
        .selectFrom('git_bindings')
        .innerJoin('collections', 'collections.id', 'git_bindings.collection_id')
        .select(['git_bindings.credential_id', 'collections.id', 'collections.name'])
        .where('git_bindings.credential_id', 'in', ownIds)
        .orderBy('collections.name')
        .execute()
      const credentials = rows.map((row): Credential => {
        const mine = row.owner_id === member.id
        const its = shares.filter((share) => share.credential_id === row.id)
        return {
          id: row.id,
          name: row.name,
          kind: row.kind === 'ssh' ? 'ssh' : 'token',
          user: row.user_name,
          owner: { id: row.owner_id, name: row.owner_name },
          mine,
          sharing: mine
            ? {
                members: its
                  .filter((share) => share.subject_kind === 'member')
                  .map((share) => ({ id: share.subject, name: share.display_name ?? '' })),
                groups: its
                  .filter((share) => share.subject_kind === 'group')
                  .map((share) => share.subject),
              }
            : null,
          usedBy: mine
            ? uses
                .filter((use) => use.credential_id === row.id)
                .map((use) => ({ id: use.id, name: use.name }))
            : null,
          createdAt: row.created_at,
        }
      })
      return { credentials }
    },
  )

  app.post(
    '/api/credentials',
    {
      schema: {
        body: newCredential,
        response: { 201: z.object({ id: z.string() }), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const body = request.body
      const id = randomUUID()
      await audited(member, id, 'credential.create', async (trx) =>
        trx
          .insertInto('git_credentials')
          .values({
            id,
            owner_id: member.id,
            name: body.name,
            kind: body.kind,
            user_name: body.kind === 'token' ? (body.user ?? null) : null,
            sealed: seal(key, id, body.kind === 'token' ? body.token : body.key),
            created_at: now().toISOString(),
          })
          .execute(),
      )
      return reply.code(201).send({ id })
    },
  )

  app.put(
    '/api/credentials/:id',
    {
      schema: {
        params: byId,
        body: credentialRename,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const { id } = await owned(member, request.params.id)
      await audited(member, id, 'credential.rename', async (trx) =>
        trx
          .updateTable('git_credentials')
          .set({ name: request.body.name })
          .where('id', '=', id)
          .execute(),
      )
      return reply.code(204).send(null)
    },
  )

  // Shared with exactly these members and groups; none stops sharing it.
  app.put(
    '/api/credentials/:id/sharing',
    {
      schema: {
        params: byId,
        body: credentialSharing,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const { id } = await owned(member, request.params.id)
      const subjects = [
        ...new Set(request.body.members.filter((subject) => subject !== member.id)),
      ].map((subject) => ({ credential_id: id, subject_kind: 'member', subject }))
      const groups = [...new Set(request.body.groups)].map((subject) => ({
        credential_id: id,
        subject_kind: 'group',
        subject,
      }))
      if (subjects.length > 0) {
        const known = await db
          .selectFrom('members')
          .select('id')
          .where(
            'id',
            'in',
            subjects.map((s) => s.subject),
          )
          .execute()
        if (known.length !== subjects.length)
          throw httpError(400, 'no such member', 'unknown_member')
      }
      await audited(member, id, 'credential.share', async (trx) => {
        await trx.deleteFrom('git_credential_shares').where('credential_id', '=', id).execute()
        if (subjects.length + groups.length > 0)
          await trx
            .insertInto('git_credential_shares')
            .values([...subjects, ...groups])
            .execute()
      })
      return reply.code(204).send(null)
    },
  )

  // ponytail: the bindings a deletion stops (their `credential_id` set to none) are listed first by the credentials
  // page, S9a step 9.
  app.delete(
    '/api/credentials/:id',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      const { id } = await owned(member, request.params.id)
      await audited(member, id, 'credential.delete', async (trx) =>
        trx.deleteFrom('git_credentials').where('id', '=', id).execute(),
      )
      return reply.code(204).send(null)
    },
  )
}
