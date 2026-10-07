// A document's own read and edit lists: set by whoever may edit it, never giving more than its parent
// gives (FR-A-08, FR-A-09, FR-A-12).
import { documentPermissionViews, documentPermissions, type Role } from '@homelab/contract/content'
import { errorResponse } from '@homelab/contract/errors'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import { z } from 'zod'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'
import { placeOf } from './places.ts'
import { checkedRoles, grantViews, writeGrants } from './roles.ts'
import { rightsAt, type Place, type Who } from './rights.ts'

const byId = z.object({ id: z.string() })

// The groups a member last signed in with.
const groupsOf = async (db: Kysely<DB>, memberId: string): Promise<string[]> => {
  const row = await db
    .selectFrom('sessions')
    .select('groups')
    .where('member_id', '=', memberId)
    .orderBy('created_at', 'desc')
    .executeTakeFirst()
  const groups: unknown = JSON.parse(row?.groups ?? '[]')
  return Array.isArray(groups)
    ? groups.filter((group): group is string => typeof group === 'string')
    : []
}

// Whether the parent gives this role's subject this right: the rule, asked as that subject.
// ponytail: a system administrator named by a document is judged without their administrator group,
// so naming one where the parent does not is refused; read the admin group here if that bites.
const parentGives = async (db: Kysely<DB>, parent: Place, { right, subject }: Role) => {
  const who: Who =
    subject.kind === 'member'
      ? { id: subject.id, groups: await groupsOf(db, subject.id), isAdmin: false }
      : { id: '', groups: subject.kind === 'group' ? [subject.name] : [], isAdmin: false }
  const rights = rightsAt(who, parent)
  return right === 'edit' ? rights.edit : rights.read
}

// The document, its collection and the member's rights there: 404 when they may not read it.
const located = async (db: Kysely<DB>, member: Member, id: string) => {
  const row = await db
    .selectFrom('documents')
    .select('collection_id')
    .where('id', '=', id)
    .executeTakeFirst()
  const place = row === undefined ? undefined : await placeOf(db, id)
  const rights = place === undefined ? undefined : rightsAt(member, place)
  if (row === undefined || place === undefined || rights === undefined || !rights.read) {
    throw httpError(404, 'no such document')
  }
  return { collectionId: row.collection_id, place, rights }
}

export const registerDocumentPermissions = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  now: () => Date,
): void => {
  app.get(
    '/api/documents/:id/permissions',
    {
      schema: { params: byId, response: { 200: documentPermissionViews, default: errorResponse } },
    },
    async (request, _reply) => {
      const member = await authenticate(request)
      const { collectionId } = await located(db, member, request.params.id)
      const grants = await grantViews(db, collectionId, request.params.id)
      const listOf = (right: 'read' | 'edit') => {
        const subjects = grants.filter((grant) => grant.right === right).map((g) => g.subject)
        return subjects.length === 0 ? null : subjects
      }
      return { read: listOf('read'), edit: listOf('edit') }
    },
  )

  app.put(
    '/api/documents/:id/permissions',
    {
      schema: {
        params: byId,
        body: documentPermissions,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const { collectionId, place, rights } = await located(db, member, request.params.id)
      if (!rights.edit) throw httpError(403, 'only who may edit a document changes its permissions')
      const { read, edit } = request.body
      const roles = await checkedRoles(db, [
        ...(read ?? []).map((subject) => ({ right: 'read' as const, subject })),
        ...(edit ?? []).map((subject) => ({ right: 'edit' as const, subject })),
      ])
      const parent: Place = { ...place, documents: place.documents.slice(0, -1) }
      for (const role of roles) {
        if (!(await parentGives(db, parent, role))) {
          throw httpError(400, 'a document cannot give more than its parent gives')
        }
      }
      await withAudit(
        db,
        async (trx) => writeGrants(trx, collectionId, request.params.id, roles),
        () => ({
          actor: { member: member.id },
          action: 'document.permissions',
          target: { kind: 'document', id: request.params.id },
          outcome: 'done',
        }),
        now,
      )
      return reply.code(204).send(null)
    },
  )
}
