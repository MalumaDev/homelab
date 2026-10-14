// A document's history read (components.md `history`; FR-D-01 to FR-D-03, AC-D-03-1): its versions newest first,
// a page at a time, each numbered from the first, with its date and authors, and any one version's content, for
// whoever may read the document. One history for both storages: a git collection's commits are made from these
// versions (data-model.md, `versions`).
import { errorResponse } from '@homelab/contract/errors'
import {
  version,
  versionList,
  versionPage,
  versionSummary,
  type VersionSummary,
} from '@homelab/contract/history'
import { documentContent } from '@homelab/contract/document-content'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import { z } from 'zod'
import { documentAt } from '../access/places.ts'
import { httpError, type App } from '../app.ts'
import type { Member } from '../identity/identity.ts'
import type { Restore } from '../realtime/realtime.ts'
import type { DB } from '../storage/database-types.ts'

const byId = z.object({ id: z.string() })

interface Numbered {
  readonly id: string
  readonly created_at: string
  readonly outside: string | null
  readonly restored_from: string | null
  readonly number: number
}

// Every version of a document, oldest first, with its number: dates and identifiers only, the contents left.
const numbered = async (db: Kysely<DB>, documentId: string): Promise<Numbered[]> =>
  (
    await db
      .selectFrom('versions')
      .select(['id', 'created_at', 'outside', 'restored_from'])
      .where('document_id', '=', documentId)
      .orderBy('created_at')
      .orderBy('id')
      .execute()
  ).map((row, at) => ({ ...row, number: at + 1 }))

// Some versions as the history shows them: their authors named, in the order of their first change.
const summaries = async (
  db: Kysely<DB>,
  all: readonly Numbered[],
  shown: readonly Numbered[],
): Promise<VersionSummary[]> => {
  const authors = await db
    .selectFrom('version_authors')
    .innerJoin('members', 'members.id', 'version_authors.member_id')
    .select(['version_authors.version_id', 'version_authors.agent', 'members.display_name'])
    .where('version_authors.version_id', 'in', [...shown.map((row) => row.id), ''])
    .orderBy('version_authors.position')
    .execute()
  return shown.map((row) => ({
    id: row.id,
    number: row.number,
    createdAt: row.created_at,
    authors: authors
      .filter((each) => each.version_id === row.id)
      .map((each) => ({ name: each.display_name, agent: each.agent })),
    outside: row.outside,
    restoredFrom: all.find((each) => each.id === row.restored_from)?.number ?? null,
  }))
}

export const registerHistory = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  restore: Restore,
): void => {
  app.get(
    '/api/documents/:id/versions',
    {
      schema: {
        params: byId,
        querystring: versionPage,
        response: { 200: versionList, default: errorResponse },
      },
    },
    async (request, _reply) => {
      const member = await authenticate(request)
      if ((await documentAt(db, member, request.params.id)) === undefined)
        throw httpError(404, 'no such document')
      const all = await numbered(db, request.params.id)
      const { before, limit } = request.query
      const shown = all
        .filter((row) => before === undefined || row.number < before)
        .toReversed()
        .slice(0, limit)
      return { versions: await summaries(db, all, shown) }
    },
  )

  app.get(
    '/api/versions/:id',
    { schema: { params: byId, response: { 200: version, default: errorResponse } } },
    async (request, _reply) => {
      const member = await authenticate(request)
      const row = await db
        .selectFrom('versions')
        .select(['document_id', 'content'])
        .where('id', '=', request.params.id)
        .executeTakeFirst()
      // A version of a document the member may not read does not exist for them (FR-A-11).
      if (row === undefined || (await documentAt(db, member, row.document_id)) === undefined)
        throw httpError(404, 'no such version')
      const all = await numbered(db, row.document_id)
      const own = all.filter((each) => each.id === request.params.id)
      const [summary] = await summaries(db, all, own)
      if (summary === undefined) throw httpError(404, 'no such version')
      return { ...summary, content: documentContent.parse(JSON.parse(row.content)) }
    },
  )

  app.post(
    '/api/versions/:id/restore',
    { schema: { params: byId, response: { 200: versionSummary, default: errorResponse } } },
    async (request, _reply) => {
      const member = await authenticate(request)
      const row = await db
        .selectFrom('versions')
        .select(['document_id', 'content'])
        .where('id', '=', request.params.id)
        .executeTakeFirst()
      const found = row === undefined ? undefined : await documentAt(db, member, row.document_id)
      if (row === undefined || found === undefined) throw httpError(404, 'no such version')
      // An editor of the document, and not while it is in the trash (FR-B-07).
      if (!found.rights.edit || found.located.status === 'trashed')
        throw httpError(403, 'only an editor restores a version')
      const from = (await numbered(db, row.document_id)).find(
        (each) => each.id === request.params.id,
      )
      const title = await db
        .selectFrom('documents')
        .select('title')
        .where('id', '=', row.document_id)
        .executeTakeFirstOrThrow()
      await restore(
        row.document_id,
        documentContent.parse(JSON.parse(row.content)),
        member.id,
        request.params.id,
        `Restore: ${title.title} (version ${String(from?.number ?? '')})`,
      )
      const all = await numbered(db, row.document_id)
      const [summary] = await summaries(db, all, all.slice(-1))
      if (summary === undefined) throw httpError(404, 'no such version')
      return summary
    },
  )
}
