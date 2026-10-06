// Collections and documents (components.md `content`; FR-B-01, FR-B-04, FR-B-16).
import { randomUUID } from 'node:crypto'
import {
  collection,
  collections,
  document,
  documents,
  newCollection,
  newDocument,
} from '@homelab/contract/content'
import { errorResponse } from '@homelab/contract/errors'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import { z } from 'zod'
import { mayCreate, reaches } from '../access/access.ts'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'

const byId = z.object({ id: z.string() })

export const registerContent = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  now: () => Date,
): void => {
  // A collection the member may not reach does not exist for them (FR-A-11).
  const reachable = async (member: Member, id: string) => {
    const row = await db
      .selectFrom('collections')
      .select(['id', 'kind', 'owner_id'])
      .where('id', '=', id)
      .executeTakeFirst()
    if (row === undefined || !reaches(member, row)) throw httpError(404, 'no such collection')
    return row
  }

  app.get(
    '/api/collections',
    { schema: { response: { 200: collections, default: errorResponse } } },
    async (request, _reply) => {
      const member = await authenticate(request)
      // ponytail: filters every collection in memory; S2's permissions make it one SQL query (decision-4).
      const rows = await db
        .selectFrom('collections')
        .select(['id', 'name', 'kind', 'owner_id'])
        .orderBy('name')
        .execute()
      return {
        collections: rows
          .filter((row) => reaches(member, row))
          .map((row) => ({
            id: row.id,
            name: row.name,
            kind: row.kind === 'shared' ? ('shared' as const) : ('personal' as const),
            storage: 'database' as const,
          })),
      }
    },
  )

  app.post(
    '/api/collections',
    { schema: { body: newCollection, response: { 201: collection, default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      const { name, kind } = request.body
      if (!mayCreate(member, kind)) {
        throw httpError(403, 'only administrators create shared collections')
      }
      const id = randomUUID()
      await withAudit(
        db,
        async (trx) =>
          trx
            .insertInto('collections')
            .values({
              id,
              name,
              kind,
              storage: 'database',
              owner_id: kind === 'personal' ? member.id : null,
              created_at: now().toISOString(),
            })
            .execute(),
        () => ({
          actor: { member: member.id },
          action: 'collection.create',
          target: { kind: 'collection', id },
          outcome: 'done',
        }),
        now,
      )
      return reply.code(201).send({ id, name, kind, storage: 'database' })
    },
  )

  app.get(
    '/api/collections/:id/documents',
    { schema: { params: byId, response: { 200: documents, default: errorResponse } } },
    async (request, _reply) => {
      const member = await authenticate(request)
      await reachable(member, request.params.id)
      const rows = await db
        .selectFrom('documents')
        .select(['id', 'title'])
        .where('collection_id', '=', request.params.id)
        .where('parent_id', 'is', null)
        .orderBy('created_at')
        .execute()
      return { documents: rows }
    },
  )

  app.post(
    '/api/collections/:id/documents',
    {
      schema: {
        params: byId,
        body: newDocument,
        response: { 201: document, default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const target = await reachable(member, request.params.id)
      const id = randomUUID()
      const at = now().toISOString()
      await withAudit(
        db,
        async (trx) =>
          trx
            .insertInto('documents')
            .values({
              id,
              collection_id: target.id,
              parent_id: null,
              title: request.body.title,
              body: '',
              created_by: member.id,
              created_at: at,
              updated_at: at,
            })
            .execute(),
        () => ({
          actor: { member: member.id },
          action: 'document.create',
          target: { kind: 'document', id },
          outcome: 'done',
        }),
        now,
      )
      return reply
        .code(201)
        .send({ id, collectionId: target.id, title: request.body.title, body: '', createdAt: at })
    },
  )

  app.get(
    '/api/documents/:id',
    { schema: { params: byId, response: { 200: document, default: errorResponse } } },
    async (request, _reply) => {
      const member = await authenticate(request)
      const row = await db
        .selectFrom('documents')
        .innerJoin('collections', 'collections.id', 'documents.collection_id')
        .select([
          'documents.id',
          'documents.collection_id',
          'documents.title',
          'documents.body',
          'documents.created_at',
          'collections.kind',
          'collections.owner_id',
        ])
        .where('documents.id', '=', request.params.id)
        .executeTakeFirst()
      if (row === undefined || !reaches(member, row)) throw httpError(404, 'no such document')
      return {
        id: row.id,
        collectionId: row.collection_id,
        title: row.title,
        body: row.body,
        createdAt: row.created_at,
      }
    },
  )
}
