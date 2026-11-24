// The audit read and exported by administrators (components.md `audit`; FR-D-11, AC-D-11-1, AC-D-11-2): its
// entries newest first, filtered by actor (a member, or an agent by its token), document, action and dates, a
// page at a time; the same filters streamed as CSV (RFC 4180), a page of the database at a time. Reading and
// exporting it are audited themselves (FR-D-07).
import { Readable } from 'node:stream'
import { auditFilters, auditList, auditPage, type AuditFilters } from '@homelab/contract/audit'
import { errorResponse } from '@homelab/contract/errors'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import { z } from 'zod'
import { httpError, type App } from '../app.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'
import { withAudit } from './audit.ts'

// The entries the filters keep, newest first, before an entry's number, at most `limit`.
const entries = async (
  db: Kysely<DB>,
  filters: Readonly<AuditFilters>,
  before: number | undefined,
  limit: number,
) => {
  let query = db
    .selectFrom('audit')
    .leftJoin('members', 'members.id', 'audit.actor_member')
    // The target named while it exists: a document's title, a collection's name, a member's; never what
    // a personal collection holds, which stays its owner's (FR-B-16).
    .leftJoin('documents', (join) =>
      join.onRef('documents.id', '=', 'audit.target_id').on('audit.target_kind', '=', 'document'),
    )
    .leftJoin('collections as held', (join) =>
      join.onRef('held.id', '=', 'documents.collection_id').on('held.kind', '=', 'shared'),
    )
    .leftJoin('collections', (join) =>
      join
        .onRef('collections.id', '=', 'audit.target_id')
        .on('audit.target_kind', '=', 'collection')
        .on('collections.kind', '=', 'shared'),
    )
    .leftJoin('members as named', (join) =>
      join.onRef('named.id', '=', 'audit.target_id').on('audit.target_kind', '=', 'member'),
    )
    // An emergency access by its reason (AC-A-20-2).
    .leftJoin('emergency_access', (join) =>
      join
        .onRef('emergency_access.id', '=', 'audit.target_id')
        .on('audit.target_kind', '=', 'emergency'),
    )
    // A personal collection given away, archived or restored, by its reason (FR-B-17).
    .leftJoin('collection_changes', (join) =>
      join
        .onRef('collection_changes.id', '=', 'audit.target_id')
        .on('audit.target_kind', '=', 'collection-change'),
    )
    .select([
      'audit.id',
      'audit.at',
      'audit.actor_member',
      'members.display_name',
      'audit.actor_agent',
      'audit.action',
      'audit.target_kind',
      'audit.target_id',
      'audit.outcome',
      (row) =>
        row.fn
          .coalesce(
            row.case().when('held.id', 'is not', null).then(row.ref('documents.title')).end(),
            'collections.name',
            'named.display_name',
            'emergency_access.reason',
            'collection_changes.reason',
          )
          .as('target_title'),
    ])
  if (filters.member !== undefined) query = query.where('audit.actor_member', '=', filters.member)
  if (filters.agent !== undefined) query = query.where('audit.actor_agent', '=', filters.agent)
  if (filters.document !== undefined)
    query = query
      .where('audit.target_kind', '=', 'document')
      .where('audit.target_id', '=', filters.document)
  if (filters.action !== undefined) query = query.where('audit.action', '=', filters.action)
  if (filters.from !== undefined) query = query.where('audit.at', '>=', filters.from)
  if (filters.to !== undefined) query = query.where('audit.at', '<=', filters.to)
  if (before !== undefined) query = query.where('audit.id', '<', before)
  // The entry's number is SQLite's row id, never empty; the generated types cannot know it.
  return (await query.orderBy('audit.id', 'desc').limit(limit).execute()).map((row) => ({
    ...row,
    id: row.id ?? 0,
  }))
}

type Row = Awaited<ReturnType<typeof entries>>[number]

// RFC 4180: a value holding a comma, a quote or a line break is quoted, its quotes doubled. One a spreadsheet
// would run as a formula is written as text first (OWASP's CSV injection advice).
const cell = (value: string): string => {
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

const line = (values: readonly string[]): string => `${values.map(cell).join(',')}\r\n`

const csvOf = (row: Readonly<Row>): string =>
  line([
    row.at,
    row.display_name ?? '',
    row.actor_member,
    row.actor_agent ?? '',
    row.action,
    row.target_kind,
    row.target_id,
    row.outcome,
  ])

export const registerAuditRead = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  now: () => Date,
): void => {
  const administrator = async (request: FastifyRequest): Promise<Member> => {
    const member = await authenticate(request)
    if (!member.isAdmin) throw httpError(403, 'only an administrator reads the audit')
    return member
  }
  const audited = async (member: Readonly<Member>, action: string) =>
    withAudit(
      db,
      async () => Promise.resolve(),
      () => ({
        actor: { member: member.id },
        action,
        target: { kind: 'audit', id: 'audit' },
        outcome: 'done' as const,
      }),
      now,
    )

  app.get(
    '/api/audit',
    { schema: { querystring: auditPage, response: { 200: auditList, default: errorResponse } } },
    async (request, _reply) => {
      const member = await administrator(request)
      const { before, limit, ...filters } = request.query
      await audited(member, 'audit.read')
      // One more than asked: whether another page follows.
      const rows = await entries(db, filters, before, limit + 1)
      const shown = rows.slice(0, limit)
      return {
        entries: shown.map((row) => ({
          id: row.id,
          at: row.at,
          actor: { id: row.actor_member, name: row.display_name ?? '' },
          agent: row.actor_agent,
          action: row.action,
          target: { kind: row.target_kind, id: row.target_id, title: row.target_title },
          outcome: row.outcome,
        })),
        next: rows.length > limit ? (shown.at(-1)?.id ?? null) : null,
      }
    },
  )

  app.get(
    '/api/audit/export',
    {
      schema: {
        querystring: auditFilters,
        response: { 200: z.unknown().describe('A CSV file'), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await administrator(request)
      const filters = request.query
      await audited(member, 'audit.export')
      // A page of the database at a time, however long the audit grows (S4 plan, risks).
      const pages = async function* () {
        yield line([
          'time',
          'actor',
          'actor id',
          'agent',
          'action',
          'target',
          'target id',
          'outcome',
        ])
        let before: number | undefined
        for (;;) {
          const rows = await entries(db, filters, before, 500)
          yield rows.map(csvOf).join('')
          if (rows.length < 500) return
          before = rows.at(-1)?.id
        }
      }
      return reply
        .header('content-type', 'text/csv; charset=utf-8')
        .header(
          'content-disposition',
          `attachment; filename="audit ${now().toISOString().slice(0, 10)}.csv"`,
        )
        .header('cache-control', 'private, no-store')
        .send(Readable.from(pages()))
    },
  )
}
