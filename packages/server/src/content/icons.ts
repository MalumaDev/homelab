// Icons on documents and collections (components.md `content`; FR-B-20): an editor sets a document's, a
// collection's administrator (or a personal collection's owner) a collection's. Emoji arrive with the
// administrator's setting: while it is off only the product's icons are accepted. Audited (FR-D-09).
import { errorResponse } from '@homelab/contract/errors'
import { icon as iconSchema, iconChoice, type Icon } from '@homelab/contract/icons'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import { z } from 'zod'
import { collectionOf, documentAt } from '../access/places.ts'
import { collectionRights } from '../access/rights.ts'
import { emojiOn } from '../admin/settings.ts'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'

const byId = z.object({ id: z.string() })

// An icon as kept: none, or what the contract accepts; anything else reads as none.
export const iconOf = (stored: string | null): Icon | null => {
  if (stored === null) return null
  try {
    return iconSchema.safeParse(JSON.parse(stored)).data ?? null
  } catch {
    return null
  }
}

const refuseEmoji = async (db: Kysely<DB>, chosen: Icon | null): Promise<void> => {
  if (chosen?.kind === 'emoji' && !(await emojiOn(db))) throw httpError(400, 'emoji are turned off')
}

// The audit entry of an icon set on a document or a collection (FR-D-09).
const audit = (member: Member, kind: string, id: string) => () => ({
  actor: { member: member.id },
  action: 'icon.set',
  target: { kind, id },
  outcome: 'done' as const,
})

export const registerIcons = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  now: () => Date,
): void => {
  app.put(
    '/api/documents/:id/icon',
    {
      schema: {
        params: byId,
        body: iconChoice,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const found = await documentAt(db, member, request.params.id)
      if (found === undefined) throw httpError(404, 'no such document')
      if (!found.rights.edit) throw httpError(403, 'only an editor sets a document’s icon')
      await refuseEmoji(db, request.body.icon)
      const stored = request.body.icon === null ? null : JSON.stringify(request.body.icon)
      await withAudit(
        db,
        async (trx) =>
          trx
            .updateTable('documents')
            .set({ icon: stored })
            .where('id', '=', request.params.id)
            .execute(),
        audit(member, 'document', request.params.id),
        now,
      )
      return reply.code(204).send(null)
    },
  )

  app.put(
    '/api/collections/:id/icon',
    {
      schema: {
        params: byId,
        body: iconChoice,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const place = await collectionOf(db, request.params.id)
      const rights = place === undefined ? undefined : collectionRights(member, place)
      if (rights === undefined || !rights.read) throw httpError(404, 'no such collection')
      if (!rights.administer)
        throw httpError(403, 'only a collection’s administrators set its icon')
      await refuseEmoji(db, request.body.icon)
      const stored = request.body.icon === null ? null : JSON.stringify(request.body.icon)
      await withAudit(
        db,
        async (trx) =>
          trx
            .updateTable('collections')
            .set({ icon: stored })
            .where('id', '=', request.params.id)
            .execute(),
        audit(member, 'collection', request.params.id),
        now,
      )
      return reply.code(204).send(null)
    },
  )
}
