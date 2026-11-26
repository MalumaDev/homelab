// Documents under documents: children, renaming, moving with children and ordering (components.md
// `content`; FR-B-03 to FR-B-06, FR-B-15). A document's identifier never changes, so links survive.
import { randomUUID } from 'node:crypto'
import {
  document,
  documentPlace,
  documentRename,
  documents,
  newDocument,
} from '@homelab/contract/content'
import { errorResponse } from '@homelab/contract/errors'
import type { FastifyRequest } from 'fastify'
import { sql, type Kysely, type Transaction } from 'kysely'
import { z } from 'zod'
import { collectionOf, documentAt, readableChildren } from '../access/places.ts'
import { collectionRights, type Rights } from '../access/rights.ts'
import { httpError, type App } from '../app.ts'
import { actorOf, withAudit } from '../audit/audit.ts'
import { holdsBinding, partAt, partOf } from '../git/parts.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'
import { toMarkdown } from '@homelab/editor-schema/markdown'
import { fullProfile } from '@homelab/editor-schema/profiles'
import type { LiveContent } from '../realtime/realtime.ts'
import { iconOf } from './icons.ts'
import { copyInto, templateCopy, type TemplateCopy } from './templates.ts'

const byId = z.object({ id: z.string() })

const siblings = (trx: Transaction<DB>, collectionId: string, parentId: string | null) =>
  trx
    .selectFrom('documents')
    .where('collection_id', '=', collectionId)
    .where('parent_id', parentId === null ? 'is' : '=', parentId)
    .where('template', '=', 0)

// A new document, last among its siblings, recorded with its audit entry (FR-B-04, FR-D-09); from a
// template, its copy (FR-B-11), the template's title where none is given.
export const createDocument = async (
  db: Kysely<DB>,
  member: Member,
  at: string,
  {
    collectionId,
    parentId,
    title: given,
    copy,
  }: {
    readonly collectionId: string
    readonly parentId: string | null
    readonly title: string | undefined
    readonly copy?: TemplateCopy | undefined
  },
  now: () => Date,
) => {
  const id = randomUUID()
  const title = given ?? copy?.title ?? ''
  await withAudit(
    db,
    async (trx) => {
      const next = await siblings(trx, collectionId, parentId)
        .select(sql<number>`coalesce(max(position) + 1, 0)`.as('position'))
        .executeTakeFirst()
      await trx
        .insertInto('documents')
        .values({
          id,
          collection_id: collectionId,
          parent_id: parentId,
          title,
          body: '',
          created_by: member.id,
          created_at: at,
          updated_at: at,
          position: next?.position ?? 0,
        })
        .execute()
      if (copy !== undefined) await copyInto(trx, id, copy, at)
    },
    () => ({
      actor: actorOf(member),
      action: 'document.create',
      target: { kind: 'document', id },
      outcome: 'done',
    }),
    now,
  )
  return {
    id,
    collectionId,
    title,
    body: copy === undefined ? '' : toMarkdown(copy.content, fullProfile),
    createdAt: at,
  }
}

// Numbers a parent's children 0, 1, 2… in the given order, the moved one at its index.
const renumber = async (
  trx: Transaction<DB>,
  collectionId: string,
  parentId: string | null,
  moved?: { readonly id: string; readonly index: number },
) => {
  const rows = await siblings(trx, collectionId, parentId)
    .select('id')
    .orderBy('position')
    .orderBy('created_at')
    .execute()
  const order = rows.map((row) => row.id).filter((id) => id !== moved?.id)
  if (moved !== undefined) order.splice(Math.min(moved.index, order.length), 0, moved.id)
  for (const [position, id] of order.entries()) {
    await trx.updateTable('documents').set({ position }).where('id', '=', id).execute()
  }
}

export const registerTree = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  now: () => Date,
  live: LiveContent,
): void => {
  // A document the member may read, else 404; one they may not edit, 403 when editing is asked.
  const at = async (member: Member, id: string, editing: boolean) => {
    const found = await documentAt(db, member, id)
    if (found === undefined) throw httpError(404, 'no such document')
    if (editing && !found.rights.edit) throw httpError(403, 'only editors change this document')
    return found
  }

  app.get(
    '/api/documents/:id/documents',
    {
      config: { agents: true },
      schema: { params: byId, response: { 200: documents, default: errorResponse } },
    },
    async (request, _reply) => {
      const member = await authenticate(request)
      const { located, rights } = await at(member, request.params.id, false)
      const children = await readableChildren(
        db,
        member,
        located.collectionId,
        request.params.id,
        rights,
      )
      return {
        documents: children.map(({ id, title, icon, hasChildren, rights: { edit } }) => ({
          id,
          title,
          hasChildren,
          editable: edit,
          icon: iconOf(icon),
        })),
      }
    },
  )

  app.post(
    '/api/documents/:id/documents',
    {
      config: { agents: true },
      schema: {
        params: byId,
        body: newDocument,
        response: { 201: document, default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const { located } = await at(member, request.params.id, true)
      // A template has no tree: nothing is made under one (FR-B-11).
      const parent = await db
        .selectFrom('documents')
        .select('template')
        .where('id', '=', request.params.id)
        .executeTakeFirst()
      if (parent?.template === 1) throw httpError(409, 'a template has no documents under it')
      const { templateId } = request.body
      const created = await createDocument(
        db,
        member,
        now().toISOString(),
        {
          collectionId: located.collectionId,
          parentId: request.params.id,
          title: request.body.title,
          copy:
            templateId === undefined
              ? undefined
              : await templateCopy(db, live, located.collectionId, templateId),
        },
        now,
      )
      return reply.code(201).send(created)
    },
  )

  app.put(
    '/api/documents/:id/title',
    {
      schema: {
        params: byId,
        body: documentRename,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      await at(member, request.params.id, true)
      await withAudit(
        db,
        async (trx) =>
          trx
            .updateTable('documents')
            .set({ title: request.body.title, updated_at: now().toISOString() })
            .where('id', '=', request.params.id)
            .execute(),
        () => ({
          actor: { member: member.id },
          action: 'document.rename',
          target: { kind: 'document', id: request.params.id },
          outcome: 'done',
        }),
        now,
      )
      return reply.code(204).send(null)
    },
  )

  // Moves a document, its children with it, and orders it among its new siblings, in one change.
  app.put(
    '/api/documents/:id/place',
    {
      schema: {
        params: byId,
        body: documentPlace,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const { id } = request.params
      const { parentId, index } = request.body
      const { located } = await at(member, id, true)
      let destination: Rights
      let into = request.body.collectionId ?? located.collectionId
      if (parentId === null) {
        const collection = await collectionOf(db, into)
        if (collection === undefined) throw httpError(404, 'no such collection')
        destination = collectionRights(member, collection)
        if (!destination.read) throw httpError(404, 'no such collection')
      } else {
        const parent = await documentAt(db, member, parentId)
        if (parent === undefined) throw httpError(404, 'no such document')
        if (parent.located.path.includes(id)) {
          throw httpError(400, 'a document cannot go into itself or its children')
        }
        into = parent.located.collectionId
        destination = parent.rights
      }
      // Into another collection only from a shared one to a shared one (FR-B-05): a personal collection
      // becomes shared through its owner's request (FR-B-21).
      if (into !== located.collectionId) {
        const target = await collectionOf(db, into)
        if (located.collection.kind !== 'shared' || target?.kind !== 'shared') {
          throw httpError(400, 'a document moves between shared collections only')
        }
      }
      // Not into or out of a repository's part, a git collection or a bound subtree: its file and history would be
      // left behind (FR-B-05, S3b, FR-G-01); a bound subtree moves with its binding, never into another part nor
      // to another collection.
      const leaving = await partAt(db, id)
      const fromKey = leaving === undefined || leaving.rootId === id ? null : leaving.key
      const intoKey =
        (parentId === null ? await partOf(db, into) : await partAt(db, parentId))?.key ?? null
      if (
        fromKey !== intoKey ||
        ((intoKey !== null || into !== located.collectionId) && (await holdsBinding(db, id)))
      ) {
        throw httpError(400, 'a document does not move into or out of a repository', undefined, [
          { path: 'collectionId', code: 'other_storage' },
        ])
      }
      if (!destination.edit) throw httpError(403, 'only editors place documents here')
      const from = located.path.at(-2) ?? null
      await withAudit(
        db,
        async (trx) => {
          if (into !== located.collectionId) {
            // The document and everything under it change collection, with their own permissions.
            const below = sql`with recursive below(id) as (
                select id from documents where id = ${id}
                union all
                select documents.id from documents join below on documents.parent_id = below.id
              ) select id from below`
            await sql`update documents set collection_id = ${into} where id in (${below})`.execute(
              trx,
            )
            await sql`update permissions set collection_id = ${into} where document_id in (${below})`.execute(
              trx,
            )
          }
          await trx
            .updateTable('documents')
            .set({ parent_id: parentId })
            .where('id', '=', id)
            .execute()
          await renumber(trx, into, parentId, { id, index })
          if (from !== parentId || into !== located.collectionId)
            await renumber(trx, located.collectionId, from)
        },
        () => ({
          actor: { member: member.id },
          action: 'document.move',
          target: { kind: 'document', id },
          outcome: 'done',
        }),
        now,
      )
      return reply.code(204).send(null)
    },
  )
}
