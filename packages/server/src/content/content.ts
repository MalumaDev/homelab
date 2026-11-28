// Collections and documents (components.md `content`; FR-B-01, FR-B-04, FR-B-16).
import { randomUUID } from 'node:crypto'
import {
  collection,
  collectionDescription,
  collectionName,
  collectionOrder,
  collections,
  document,
  documents,
  documentView,
  newCollection,
  newDocument,
} from '@homelab/contract/content'
import { documentContent } from '@homelab/contract/document-content'
import { errorResponse } from '@homelab/contract/errors'
import { extensionsFor, fullProfile } from '@homelab/editor-schema/profiles'
import { normalize } from '@homelab/editor-schema/state'
import { getSchema, type JSONContent } from '@tiptap/core'
import { reordered } from '@homelab/contract/order'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import { z } from 'zod'
import { mayCreate } from '../access/access.ts'
import { administered, checkedRoles, writeGrants } from '../access/roles.ts'
import {
  collectionOf,
  documentAt,
  readableChildren,
  readableCollections,
} from '../access/places.ts'
import { collectionRights, roleOf, throughEmergency } from '../access/rights.ts'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'
import type { Viewed } from './home.ts'
import { iconOf } from './icons.ts'
import { lockView } from './locks.ts'
import { tagsOf } from './tags.ts'
import type { GitState, GitStore } from '../git/git-store.ts'
import { inGit } from '../git/parts.ts'
import type { LiveContent } from '../realtime/realtime.ts'
import { templateCopy } from './templates.ts'
import { createDocument } from './tree.ts'

const byId = z.object({ id: z.string() })

export const registerContent = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  now: () => Date,
  live: LiveContent,
  git: Readonly<GitStore>,
  // A member read a document's page: the home's recent views (FR-E-13).
  viewed: Viewed,
  // Whether the computer's git can be used: in the desktop app it may be missing or not fixed (FR-G-25).
  gitState: () => GitState | Promise<GitState>,
): void => {
  // A collection the member may not read does not exist for them (FR-A-11).
  const readable = async (member: Member, id: string) => {
    const place = await collectionOf(db, id)
    const rights = place === undefined ? undefined : collectionRights(member, place)
    if (rights === undefined || !rights.read) throw httpError(404, 'no such collection')
    return rights
  }

  app.get(
    '/api/collections',
    {
      schema: { response: { 200: collections, default: errorResponse } },
      config: { agents: true },
    },
    async (request, _reply) => {
      const member = await authenticate(request)
      const rows = await readableCollections(db, member)
      // ponytail: one more query per collection for the member's role; one query for all when a
      // member's list grows past tens.
      const places = await Promise.all(rows.map(async (row) => collectionOf(db, row.id)))
      return {
        collections: rows.flatMap((row, index) => {
          const place = places[index]
          return place === undefined
            ? []
            : [
                {
                  id: row.id,
                  name: row.name,
                  kind: place.kind,
                  storage: row.storage === 'git' ? ('git' as const) : ('database' as const),
                  role: roleOf(member, place),
                  icon: iconOf(row.icon),
                  archived: row.archived_at !== null,
                  movedTo: row.moved_to,
                },
              ]
        }),
      }
    },
  )

  // The member moves collections before or after another of the same tree, applied to the order they have
  // now, so moves from two tabs both stay; it changes no other member's (FR-B-22). A preference, like the
  // theme, so not audited.
  app.put(
    '/api/me/collection-order',
    { schema: { body: collectionOrder, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      const { ids: moved, target, position } = request.body
      for (const id of [...moved, target]) await readable(member, id)
      // Read and written in one transaction, so two moves at once are applied one after the other.
      await db.transaction().execute(async (trx) => {
        const all = await readableCollections(trx, member)
        const kind = all.find((each) => each.id === target)?.kind
        const tree = all.filter((each) => each.kind === kind).map((each) => each.id)
        if (!moved.every((id) => tree.includes(id)))
          throw httpError(400, 'a collection moves only within its own tree')
        const order = reordered(tree, moved, target, position)
        await trx
          .deleteFrom('collection_order')
          .where('member_id', '=', member.id)
          .where('collection_id', 'in', order)
          .execute()
        await trx
          .insertInto('collection_order')
          .values(
            order.map((id, at) => ({ member_id: member.id, collection_id: id, position: at })),
          )
          .execute()
      })
      return reply.code(204).send(null)
    },
  )

  app.post(
    '/api/collections',
    { schema: { body: newCollection, response: { 201: collection, default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      const { name, kind, roles = [], storage = 'database' } = request.body
      if (!mayCreate(member, kind)) {
        throw httpError(403, 'only administrators create shared collections')
      }
      if (kind === 'personal' && roles.length > 0) {
        throw httpError(400, 'a personal collection is shared by invitation, not roles')
      }
      if (storage === 'git') {
        const state = await gitState()
        if (state !== 'usable') throw httpError(409, `git is ${state}`, `git-${state}`)
      }
      const checked = await checkedRoles(db, roles)
      const id = randomUUID()
      // Its repository first, with its first commit; a repository left by a failure after is never used.
      const gitHead = storage === 'git' ? await (await git.create(id)).head() : null
      await withAudit(
        db,
        async (trx) => {
          await trx
            .insertInto('collections')
            .values({
              id,
              name,
              kind,
              storage,
              git_head: gitHead,
              owner_id: kind === 'personal' ? member.id : null,
              created_at: now().toISOString(),
            })
            .execute()
          await writeGrants(trx, id, null, checked)
        },
        () => ({
          actor: { member: member.id },
          action: 'collection.create',
          target: { kind: 'collection', id },
          outcome: 'done',
        }),
        now,
      )
      return reply.code(201).send({
        id,
        name,
        kind,
        storage,
        role: kind === 'personal' ? 'owner' : 'admin',
        icon: null,
        archived: false,
        movedTo: null,
      })
    },
  )

  // A collection's description, for whoever reads it; written by whoever renames it (FR-B-19, FR-A-07).
  app.get(
    '/api/collections/:id/description',
    { schema: { params: byId, response: { 200: collectionDescription, default: errorResponse } } },
    async (request, _reply) => {
      await readable(await authenticate(request), request.params.id)
      const row = await db
        .selectFrom('collections')
        .select('description')
        .where('id', '=', request.params.id)
        .executeTakeFirstOrThrow()
      return {
        content:
          row.description === null ? null : documentContent.parse(JSON.parse(row.description)),
      }
    },
  )

  app.put(
    '/api/collections/:id/description',
    {
      schema: {
        params: byId,
        body: collectionDescription,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      await administered(db, member, request.params.id)
      const given = request.body.content
      let kept: JSONContent | null = null
      if (given !== null) {
        try {
          // Its nodes, their order and their attributes, as the editor would hold them.
          getSchema(extensionsFor(fullProfile)).nodeFromJSON(given).check()
          kept = normalize(given, fullProfile)
        } catch {
          throw httpError(400, 'not a document the editor holds', 'invalid_content', [
            { path: 'content', code: 'invalid' },
          ])
        }
      }
      // Nothing written is no description: no empty block on the page (AC-B-19-1).
      const blank = (kept?.content ?? []).every(
        (node) => node.type === 'paragraph' && (node.content ?? []).length === 0,
      )
      await withAudit(
        db,
        async (trx) =>
          trx
            .updateTable('collections')
            .set({ description: kept === null || blank ? null : JSON.stringify(kept) })
            .where('id', '=', request.params.id)
            .execute(),
        () => ({
          actor: { member: member.id },
          action: 'collection.describe',
          target: { kind: 'collection', id: request.params.id },
          outcome: 'done',
        }),
        now,
      )
      return reply.code(204).send(null)
    },
  )

  // Its collection administrators rename a collection; a personal one, its owner (FR-A-07).
  app.put(
    '/api/collections/:id/name',
    {
      schema: {
        params: byId,
        body: collectionName,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      await administered(db, member, request.params.id)
      await withAudit(
        db,
        async (trx) =>
          trx
            .updateTable('collections')
            .set({ name: request.body.name })
            .where('id', '=', request.params.id)
            .execute(),
        () => ({
          actor: { member: member.id },
          action: 'collection.rename',
          target: { kind: 'collection', id: request.params.id },
          outcome: 'done',
        }),
        now,
      )
      return reply.code(204).send(null)
    },
  )

  app.get(
    '/api/collections/:id/documents',
    {
      config: { agents: true },
      schema: { params: byId, response: { 200: documents, default: errorResponse } },
    },
    async (request, _reply) => {
      const member = await authenticate(request)
      const rights = await readable(member, request.params.id)
      const children = await readableChildren(db, member, request.params.id, null, rights)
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
    '/api/collections/:id/documents',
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
      const rights = await readable(member, request.params.id)
      if (!rights.edit) throw httpError(403, 'only editors create documents here')
      const created = await createDocument(
        db,
        member,
        now().toISOString(),
        {
          collectionId: request.params.id,
          parentId: null,
          title: request.body.title,
          copy:
            request.body.templateId === undefined
              ? undefined
              : await templateCopy(db, live, request.params.id, request.body.templateId),
        },
        now,
      )
      return reply.code(201).send(created)
    },
  )

  app.get(
    '/api/documents/:id',
    { schema: { params: byId, response: { 200: documentView, default: errorResponse } } },
    async (request, _reply) => {
      const member = await authenticate(request)
      const found = await documentAt(db, member, request.params.id)
      if (found === undefined) throw httpError(404, 'no such document')
      const row = await db
        .selectFrom('documents')
        .select([
          'documents.id',
          'documents.collection_id',
          'documents.title',
          'documents.body',
          'documents.icon',
          'documents.cover',
          'documents.template',
          'documents.created_at',
        ])
        .where('documents.id', '=', request.params.id)
        .executeTakeFirst()
      if (row === undefined) throw httpError(404, 'no such document')
      // Read through emergency access, each opening is audited and is not the administrator's own reading (FR-A-20).
      if (throughEmergency(member, found.located.collection))
        await withAudit(
          db,
          async () => Promise.resolve(),
          () => ({
            actor: { member: member.id },
            action: 'emergency.read',
            target: { kind: 'document', id: row.id },
            outcome: 'done',
          }),
          now,
        )
      else await viewed(member.id, row.id)
      // Whoever reads a document reads every document above it (FR-A-09), so their titles may show.
      const above = found.located.path.slice(0, -1)
      const titles =
        above.length === 0
          ? []
          : await db
              .selectFrom('documents')
              .select(['id', 'title'])
              .where('id', 'in', above)
              .execute()
      return {
        id: row.id,
        collectionId: row.collection_id,
        title: row.title,
        body: row.body,
        createdAt: row.created_at,
        ancestors: above.map((id) => ({
          id,
          title: titles.find((each) => each.id === id)?.title ?? '',
        })),
        editable: found.rights.edit,
        status: found.located.status,
        ownStatus: found.located.ownStatus,
        tags: await tagsOf(db, row.id),
        icon: iconOf(row.icon),
        cover: row.cover,
        template: row.template === 1,
        git: await inGit(db, row.id),
        lock:
          found.lock === undefined ? null : lockView(found.lock, member, found.rights.administer),
      }
    },
  )
}
