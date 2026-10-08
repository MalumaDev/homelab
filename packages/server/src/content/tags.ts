// Tags on documents (components.md `content`; FR-B-10): an editor sets a document's tags; each member lists
// those in use on the documents they may read; a tag's colour is the same everywhere, from its name until
// an editor of a document carrying it changes it. Every change is audited (FR-D-09).
import { errorResponse } from '@homelab/contract/errors'
import { documentTags, hue as hues, tagColour, tagList, type Hue } from '@homelab/contract/tags'
import type { FastifyRequest } from 'fastify'
import type { Kysely, Transaction } from 'kysely'
import { z } from 'zod'
import { documentAt, placesOf } from '../access/places.ts'
import { rightsAt } from '../access/rights.ts'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'

const byId = z.object({ id: z.string() })
const byName = z.object({ name: z.string().max(200) })

// A new tag's colour, from its name, the same everywhere (as the agreed prototype).
export const hueOf = (name: string): Hue => {
  let sum = 0
  for (const char of name) sum += char.codePointAt(0) ?? 0
  return hues.options[sum % hues.options.length] ?? 'gray'
}

const hueIn = (value: string): Hue => hues.safeParse(value).data ?? 'gray'

// A document's tags with their colours, by name.
export const tagsOf = async (db: Kysely<DB> | Transaction<DB>, documentId: string) =>
  (
    await db
      .selectFrom('document_tags')
      .innerJoin('tags', 'tags.name', 'document_tags.tag')
      .select(['tags.name', 'tags.hue'])
      .where('document_tags.document_id', '=', documentId)
      .orderBy('tags.name')
      .execute()
  ).map((row) => ({ name: row.name, hue: hueIn(row.hue) }))

export const registerTags = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  now: () => Date,
): void => {
  app.put(
    '/api/documents/:id/tags',
    {
      schema: {
        params: byId,
        body: documentTags,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const found = await documentAt(db, member, request.params.id)
      if (found === undefined) throw httpError(404, 'no such document')
      if (!found.rights.edit) throw httpError(403, 'only an editor tags a document')
      const names = [...new Set(request.body.tags)]
      await withAudit(
        db,
        async (trx) => {
          for (const name of names) {
            await trx
              .insertInto('tags')
              .values({ name, hue: hueOf(name) })
              .onConflict((conflict) => conflict.column('name').doNothing())
              .execute()
          }
          await trx
            .deleteFrom('document_tags')
            .where('document_id', '=', request.params.id)
            .execute()
          if (names.length > 0) {
            await trx
              .insertInto('document_tags')
              .values(names.map((tag) => ({ document_id: request.params.id, tag })))
              .execute()
          }
        },
        () => ({
          actor: { member: member.id },
          action: 'tags.set',
          target: { kind: 'document', id: request.params.id },
          outcome: 'done',
        }),
        now,
      )
      return reply.code(204).send(null)
    },
  )

  // The tags on the documents a member may read, judged in one pass (placesOf).
  app.get(
    '/api/tags',
    { schema: { response: { 200: tagList, default: errorResponse } } },
    async (request, _reply) => {
      const member = await authenticate(request)
      const rows = await db
        .selectFrom('document_tags')
        .innerJoin('tags', 'tags.name', 'document_tags.tag')
        .select(['document_tags.document_id', 'tags.name', 'tags.hue'])
        .execute()
      const places = await placesOf(db, [...new Set(rows.map((row) => row.document_id))])
      const counts = new Map<string, { hue: Hue; documents: number }>()
      for (const row of rows) {
        const place = places.get(row.document_id)
        if (place === undefined || !rightsAt(member, place).read) continue
        const known = counts.get(row.name)
        counts.set(row.name, { hue: hueIn(row.hue), documents: (known?.documents ?? 0) + 1 })
      }
      return {
        tags: [...counts]
          .map(([name, { hue, documents }]) => ({ name, hue, documents }))
          .toSorted((a, b) => a.name.localeCompare(b.name)),
      }
    },
  )

  // A tag's colour, changed by whoever may edit a document carrying it; for everyone, everywhere.
  app.put(
    '/api/tags/:name',
    {
      schema: {
        params: byName,
        body: tagColour,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const carriers = await db
        .selectFrom('document_tags')
        .select('document_id')
        .where('tag', '=', request.params.name)
        .execute()
      const places = await placesOf(
        db,
        carriers.map((row) => row.document_id),
      )
      const rights = [...places.values()].map((place) => rightsAt(member, place))
      if (!rights.some((right) => right.read)) throw httpError(404, 'no such tag')
      if (!rights.some((right) => right.edit))
        throw httpError(403, 'only an editor of a document carrying it colours a tag')
      await withAudit(
        db,
        async (trx) =>
          trx
            .updateTable('tags')
            .set({ hue: request.body.hue })
            .where('name', '=', request.params.name)
            .execute(),
        () => ({
          actor: { member: member.id },
          action: 'tag.colour',
          target: { kind: 'tag', id: request.params.name },
          outcome: 'done',
        }),
        now,
      )
      return reply.code(204).send(null)
    },
  )
}
