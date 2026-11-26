// A document's versions while it is edited in real time (FR-D-01, FR-D-02): one at most every interval and
// one when the last participant leaves, each only when something changed since the one before, naming every
// member who changed it since, in the order of their first change, or whoever changed it outside a git
// collection's files (`Name <address>`, FR-C-06); the editor's JSON kept as it was. S4 reads, compares and
// restores them.
import { randomUUID } from 'node:crypto'
import { attachmentsIn } from '@homelab/editor-schema/attachments'
import type { JSONContent } from '@tiptap/core'
import type { Kysely, Transaction } from 'kysely'
import { referTo } from '../content/attachments.ts'
import { withAudit } from '../audit/audit.ts'
import type { DB } from '../storage/database-types.ts'

// Who changed a document: a member, or a member through an agent, named by its token (FR-G-09).
export type Author = string | { readonly member: string; readonly agent: string }

export const memberOf = (author: Author): string =>
  typeof author === 'string' ? author : author.member

// A version written, within a transaction: its content, the attachments it refers to and its authors; the
// version a restore came from, if so (FR-D-05).
export const insertVersion = async (
  trx: Transaction<DB>,
  documentId: string,
  content: JSONContent,
  authors: readonly Author[],
  at: string,
  outside?: string,
  restoredFrom?: string,
): Promise<void> => {
  const id = randomUUID()
  await trx
    .insertInto('versions')
    .values({
      id,
      document_id: documentId,
      created_at: at,
      content: JSON.stringify(content),
      outside: outside ?? null,
      restored_from: restoredFrom ?? null,
    })
    .execute()
  await referTo(trx, documentId, attachmentsIn(content))
  if (authors.length > 0)
    await trx
      .insertInto('version_authors')
      .values(
        authors.map((author, position) => ({
          version_id: id,
          position,
          member_id: memberOf(author),
          agent: typeof author === 'string' ? null : author.agent,
        })),
      )
      .execute()
}

// A version recorded, with its audit entry (FR-D-07): its first author the actor, or, for a change made
// outside a git collection's files, the member whose action brought it in (`by`).
export const recordVersion = async (
  db: Kysely<DB>,
  documentId: string,
  content: JSONContent,
  authors: readonly Author[],
  at: string,
  outside?: string,
  by?: string,
): Promise<boolean> => {
  const last = await db
    .selectFrom('versions')
    .select('content')
    .where('document_id', '=', documentId)
    .orderBy('created_at', 'desc')
    .executeTakeFirst()
  if ((authors.length === 0 && outside === undefined) || last?.content === JSON.stringify(content))
    return false
  await withAudit(
    db,
    async (trx) => insertVersion(trx, documentId, content, authors, at, outside),
    () => ({
      actor: typeof authors[0] === 'object' ? authors[0] : { member: authors[0] ?? by ?? '' },
      action: 'document.version',
      target: { kind: 'document', id: documentId },
      outcome: 'done' as const,
    }),
    () => new Date(at),
  )
  return true
}
