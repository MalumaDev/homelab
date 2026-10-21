// A shared collection's roles: listed and replaced by its administrators (FR-A-07). A collection with no
// collection administrator is the system administrators', which the rule already gives them.
import { randomUUID } from 'node:crypto'
import { roleList, roleViews, type Role, type RoleViews } from '@homelab/contract/content'
import { errorResponse } from '@homelab/contract/errors'
import type { FastifyRequest } from 'fastify'
import type { Kysely, Transaction } from 'kysely'
import { z } from 'zod'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'
import type { AccessChanged } from '../content/access-requests.ts'
import { collectionOf, grantOf } from './places.ts'
import { collectionRights } from './rights.ts'

const byId = z.object({ id: z.string() })

const key = ({ right, subject }: Role): string =>
  [
    right,
    subject.kind,
    subject.kind === 'group' ? subject.name : subject.kind === 'member' ? subject.id : '',
  ].join('\u0000')

// Roles as given, once each; a role naming no member is refused (400).
export const checkedRoles = async (db: Kysely<DB>, roles: readonly Role[]): Promise<Role[]> => {
  const once = [...new Map(roles.map((role) => [key(role), role])).values()]
  const named = once.flatMap(({ subject }) => (subject.kind === 'member' ? [subject.id] : []))
  if (named.length > 0) {
    const found = await db.selectFrom('members').select('id').where('id', 'in', named).execute()
    if (new Set(found.map((row) => row.id)).size !== new Set(named).size) {
      throw httpError(400, 'a role names no member')
    }
  }
  return once
}

// Replaces the grants of a collection (no document) or of one of its documents.
export const writeGrants = async (
  trx: Transaction<DB>,
  collectionId: string,
  documentId: string | null,
  roles: readonly Role[],
): Promise<void> => {
  await trx
    .deleteFrom('permissions')
    .where('collection_id', '=', collectionId)
    .where('document_id', documentId === null ? 'is' : '=', documentId)
    .execute()
  if (roles.length === 0) return
  await trx
    .insertInto('permissions')
    .values(
      roles.map(({ right, subject }) => ({
        id: randomUUID(),
        collection_id: collectionId,
        document_id: documentId,
        right,
        subject_kind: subject.kind,
        subject:
          subject.kind === 'group' ? subject.name : subject.kind === 'member' ? subject.id : null,
      })),
    )
    .execute()
}

// The grants of a collection (no document) or of one of its documents, members with their names.
export const grantViews = async (
  db: Kysely<DB>,
  collectionId: string,
  documentId: string | null,
): Promise<RoleViews['roles']> => {
  const rows = await db
    .selectFrom('permissions')
    .leftJoin('members', (join) =>
      join
        .onRef('members.id', '=', 'permissions.subject')
        .on('permissions.subject_kind', '=', 'member'),
    )
    .select([
      'permissions.right',
      'permissions.subject_kind',
      'permissions.subject',
      'members.display_name',
    ])
    .where('permissions.collection_id', '=', collectionId)
    .where('permissions.document_id', documentId === null ? 'is' : '=', documentId)
    .orderBy('permissions.right')
    .orderBy('permissions.subject_kind')
    .orderBy('permissions.subject')
    .execute()
  return rows.flatMap((row): RoleViews['roles'] => {
    const grant = grantOf(row)
    if (grant === undefined) return []
    const { right, subject } = grant
    if (subject.kind !== 'member') return [{ right, subject }]
    return [{ right, subject: { ...subject, name: row.display_name ?? subject.id } }]
  })
}

// A collection the member may read, with their rights in it; 404 otherwise (FR-A-11).
export const readable = async (db: Kysely<DB>, member: Member, id: string) => {
  const collection = await collectionOf(db, id)
  const rights = collection === undefined ? undefined : collectionRights(member, collection)
  if (collection === undefined || rights === undefined || !rights.read) {
    throw httpError(404, 'no such collection')
  }
  return { collection, rights }
}

// As readable, and 403 when the member may not administer it.
export const administered = async (db: Kysely<DB>, member: Member, id: string) => {
  const { collection, rights } = await readable(db, member, id)
  if (!rights.administer) throw httpError(403, 'only collection administrators do this')
  return collection
}

export const registerRoles = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  now: () => Date,
  // Who may now read what they asked for is told (FR-A-14).
  accessChanged: AccessChanged,
): void => {
  app.get(
    '/api/collections/:id/roles',
    { schema: { params: byId, response: { 200: roleViews, default: errorResponse } } },
    async (request, _reply) => {
      const member = await authenticate(request)
      // Whoever reads a collection sees who has access to it, as in Notion (owner, 2026-10-07).
      await readable(db, member, request.params.id)
      return { roles: await grantViews(db, request.params.id, null) }
    },
  )

  app.put(
    '/api/collections/:id/roles',
    {
      schema: {
        params: byId,
        body: roleList,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const collection = await administered(db, member, request.params.id)
      if (collection.kind === 'personal') {
        throw httpError(400, 'a personal collection is shared by invitation, not roles')
      }
      const roles = await checkedRoles(db, request.body.roles)
      await withAudit(
        db,
        async (trx) => writeGrants(trx, request.params.id, null, roles),
        () => ({
          actor: { member: member.id },
          action: 'collection.roles',
          target: { kind: 'collection', id: request.params.id },
          outcome: 'done',
        }),
        now,
      )
      await accessChanged(request.params.id, member.id)
      return reply.code(204).send(null)
    },
  )
}
