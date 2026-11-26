// A member's personal tokens for agents (components.md `identity`; FR-G-10, decision-7): made, listed with their
// last use, and revoked, by the member with a session only; the token shown once and kept as its SHA-256.
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { errorResponse } from '@homelab/contract/errors'
import { madeToken, newToken, tokenList } from '@homelab/contract/tokens'
import type { FastifyRequest } from 'fastify'
import { sql, type Kysely } from 'kysely'
import { z } from 'zod'
import { httpError, type App } from '../app.ts'
import { withAudit } from '../audit/audit.ts'
import type { DB } from '../storage/database-types.ts'
import type { Member } from './identity.ts'

const byId = z.object({ id: z.string() })

// `hl_` and 32 random bytes: the prefix lets secret scanners find one left in a file.
const newAgentToken = (): string => `hl_${randomBytes(32).toString('base64url')}`

const summary = (row: {
  readonly id: string
  readonly name: string
  readonly access: string
  readonly mentions: number
  readonly created_at: string
  readonly expires_at: string | null
  readonly last_used_at: string | null
}) => ({
  id: row.id,
  name: row.name,
  access: row.access === 'write' ? ('write' as const) : ('read' as const),
  mentions: row.mentions === 1,
  createdAt: row.created_at,
  expiresAt: row.expires_at,
  lastUsedAt: row.last_used_at,
})

export const registerTokens = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  now: () => Date,
): void => {
  app.get(
    '/api/tokens',
    { schema: { response: { 200: tokenList, default: errorResponse } } },
    async (request, _reply) => {
      const member = await authenticate(request)
      const rows = await db
        .selectFrom('mcp_tokens')
        .selectAll()
        .where('member_id', '=', member.id)
        .where('revoked_at', 'is', null)
        .orderBy('created_at')
        .orderBy(sql`rowid`)
        .execute()
      return { tokens: rows.map(summary) }
    },
  )

  app.post(
    '/api/tokens',
    { schema: { body: newToken, response: { 201: madeToken, default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      const { name, access, mentions, expiresAt } = request.body
      const at = now().toISOString()
      const expires = expiresAt === undefined ? null : new Date(expiresAt).toISOString()
      if (expires !== null && expires <= at)
        throw httpError(400, 'the date has passed', 'invalid', [
          { path: 'expiresAt', code: 'past' },
        ])
      const taken = await db
        .selectFrom('mcp_tokens')
        .select('id')
        .where('member_id', '=', member.id)
        .where('name', '=', name)
        .where('revoked_at', 'is', null)
        .executeTakeFirst()
      if (taken !== undefined) throw httpError(409, 'another token has this name', 'name-taken')
      const token = newAgentToken()
      const row = {
        id: randomUUID(),
        member_id: member.id,
        name,
        token_hash: createHash('sha256').update(token).digest('hex'),
        access,
        mentions: mentions ? 1 : 0,
        created_at: at,
        expires_at: expires,
        last_used_at: null,
        revoked_at: null,
      }
      await withAudit(
        db,
        async (trx) => trx.insertInto('mcp_tokens').values(row).execute(),
        () => ({
          actor: { member: member.id },
          action: 'token.create',
          target: { kind: 'token', id: row.id },
          outcome: 'done',
        }),
        now,
      )
      return reply.code(201).send({ ...summary(row), token })
    },
  )

  app.delete(
    '/api/tokens/:id',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      // Only the member's own, still in use; nothing audited otherwise.
      await withAudit(
        db,
        async (trx) => {
          const revoked = await trx
            .updateTable('mcp_tokens')
            .set({ revoked_at: now().toISOString() })
            .where('id', '=', request.params.id)
            .where('member_id', '=', member.id)
            .where('revoked_at', 'is', null)
            .executeTakeFirst()
          if (revoked.numUpdatedRows === 0n) throw httpError(404, 'no such token')
        },
        () => ({
          actor: { member: member.id },
          action: 'token.revoke',
          target: { kind: 'token', id: request.params.id },
          outcome: 'done',
        }),
        now,
      )
      return reply.code(204).send(null)
    },
  )
}
