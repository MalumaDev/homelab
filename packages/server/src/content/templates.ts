// A collection's templates (components.md `content`; FR-B-11, FR-B-12; the owner's choice of 2026-10-13): each
// a document of the collection marked `template`, edited in the editor like any other, listed apart from the
// tree, made and deleted by whoever edits the collection, never archived or trashed. A document made from one
// copies it as it is now: its title when none is given, its content, its tags and icon, and its images' refs.
// Audited (FR-D-07).
import { randomUUID } from 'node:crypto'
import { newTemplate, templateList } from '@homelab/contract/content'
import type { DocumentContent } from '@homelab/contract/document-content'
import { errorResponse } from '@homelab/contract/errors'
import { attachmentsIn } from '@homelab/editor-schema/attachments'
import { toMarkdown } from '@homelab/editor-schema/markdown'
import { fullProfile } from '@homelab/editor-schema/profiles'
import { toYDoc } from '@homelab/editor-schema/state'
import type { FastifyRequest } from 'fastify'
import { sql, type Kysely, type Transaction } from 'kysely'
import * as Y from 'yjs'
import { z } from 'zod'
import { collectionOf, documentAt } from '../access/places.ts'
import { collectionRights } from '../access/rights.ts'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { Member } from '../identity/identity.ts'
import type { LiveContent } from '../realtime/realtime.ts'
import type { DB } from '../storage/database-types.ts'
import { referTo } from './attachments.ts'
import { contentOf } from './document-content.ts'
import { iconOf } from './icons.ts'

// What a document made from a template takes from it.
export interface TemplateCopy {
  readonly title: string
  readonly content: Readonly<DocumentContent>
  readonly tags: readonly string[]
  readonly icon: string | null
}

const unknownTemplate = () =>
  httpError(400, 'no such template in this collection', 'template_unknown', [
    { path: 'templateId', code: 'unknown' },
  ])

// The template, of this collection only, as it is now.
export const templateCopy = async (
  db: Kysely<DB>,
  live: LiveContent,
  collectionId: string,
  templateId: string,
): Promise<TemplateCopy> => {
  const row = await db
    .selectFrom('documents')
    .select(['id', 'title', 'content', 'body', 'icon'])
    .where('id', '=', templateId)
    .where('collection_id', '=', collectionId)
    .where('template', '=', 1)
    .executeTakeFirst()
  if (row === undefined) throw unknownTemplate()
  const tags = await db
    .selectFrom('document_tags')
    .select('tag')
    .where('document_id', '=', templateId)
    .execute()
  return {
    title: row.title,
    content: contentOf(row, live),
    tags: tags.map((each) => each.tag),
    icon: row.icon,
  }
}

// The copy written into a document just made: its JSON, its markdown, its editor state, tags, icon and refs.
export const copyInto = async (
  trx: Transaction<DB>,
  documentId: string,
  copy: Readonly<TemplateCopy>,
  at: string,
): Promise<void> => {
  await trx
    .updateTable('documents')
    .set({
      content: JSON.stringify(copy.content),
      body: toMarkdown(copy.content, fullProfile),
      icon: copy.icon,
    })
    .where('id', '=', documentId)
    .execute()
  await trx
    .insertInto('yjs_state')
    .values({
      document_id: documentId,
      state: Buffer.from(Y.encodeStateAsUpdate(toYDoc(copy.content, fullProfile))),
      updated_at: at,
    })
    .execute()
  if (copy.tags.length > 0)
    await trx
      .insertInto('document_tags')
      .values(copy.tags.map((tag) => ({ document_id: documentId, tag })))
      .execute()
  await referTo(trx, documentId, attachmentsIn(copy.content))
}

export const registerTemplates = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  now: () => Date,
): void => {
  const rightsIn = async (member: Member, collectionId: string) => {
    const place = await collectionOf(db, collectionId)
    const rights = place === undefined ? undefined : collectionRights(member, place)
    if (rights === undefined || !rights.read) throw httpError(404, 'no such collection')
    return rights
  }

  app.get(
    '/api/collections/:id/templates',
    {
      schema: {
        params: z.object({ id: z.string() }),
        response: { 200: templateList, default: errorResponse },
      },
    },
    async (request, _reply) => {
      await rightsIn(await authenticate(request), request.params.id)
      const rows = await db
        .selectFrom('documents')
        .select(['id', 'title', 'icon'])
        .where('collection_id', '=', request.params.id)
        .where('template', '=', 1)
        .orderBy('title')
        .execute()
      return {
        templates: rows.map((row) => ({ id: row.id, title: row.title, icon: iconOf(row.icon) })),
      }
    },
  )

  app.post(
    '/api/collections/:id/templates',
    {
      schema: {
        params: z.object({ id: z.string() }),
        body: newTemplate,
        response: { 201: z.object({ id: z.string(), title: z.string() }), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const rights = await rightsIn(member, request.params.id)
      if (!rights.edit) throw httpError(403, 'only editors make templates')
      const id = randomUUID()
      const at = now().toISOString()
      await withAudit(
        db,
        async (trx) =>
          trx
            .insertInto('documents')
            .values({
              id,
              collection_id: request.params.id,
              parent_id: null,
              title: request.body.title,
              body: '',
              created_by: member.id,
              created_at: at,
              updated_at: at,
              position: 0,
              template: 1,
            })
            .execute(),
        () => ({
          actor: { member: member.id },
          action: 'template.create',
          target: { kind: 'template', id },
          outcome: 'done' as const,
        }),
        now,
      )
      return reply.code(201).send({ id, title: request.body.title })
    },
  )

  // Deleted at once, with what is under it, as a template has no trash (FR-B-12).
  app.delete(
    '/api/templates/:id',
    {
      schema: {
        params: z.object({ id: z.string() }),
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const found = await documentAt(db, member, request.params.id)
      const template = await db
        .selectFrom('documents')
        .select('id')
        .where('id', '=', request.params.id)
        .where('template', '=', 1)
        .executeTakeFirst()
      if (found === undefined || template === undefined) throw httpError(404, 'no such template')
      if (!found.rights.edit) throw httpError(403, 'only editors delete templates')
      await withAudit(
        db,
        async (trx) =>
          sql`delete from documents where id = ${request.params.id} and template = 1`.execute(trx),
        () => ({
          actor: { member: member.id },
          action: 'template.delete',
          target: { kind: 'template', id: request.params.id },
          outcome: 'done' as const,
        }),
        now,
      )
      return reply.code(204).send(null)
    },
  )
}
