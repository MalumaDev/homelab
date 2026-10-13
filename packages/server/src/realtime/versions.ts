// A document's versions while it is edited in real time (FR-D-01, FR-D-02): one at most every interval and
// one when the last participant leaves, each only when something changed since the one before, naming every
// member who changed it since, in the order of their first change, or whoever changed it outside a git
// collection's files (`Name <address>`, FR-C-06); the editor's JSON kept as it was. S4 reads, compares and
// restores them.
import { randomUUID } from 'node:crypto'
import { attachmentsIn } from '@homelab/editor-schema/attachments'
import type { JSONContent } from '@tiptap/core'
import type { Kysely } from 'kysely'
import { referTo } from '../content/attachments.ts'
import type { DB } from '../storage/database-types.ts'

export const recordVersion = async (
  db: Kysely<DB>,
  documentId: string,
  content: JSONContent,
  authors: readonly string[],
  at: string,
  outside?: string,
): Promise<boolean> => {
  const text = JSON.stringify(content)
  const last = await db
    .selectFrom('versions')
    .select('content')
    .where('document_id', '=', documentId)
    .orderBy('created_at', 'desc')
    .executeTakeFirst()
  if ((authors.length === 0 && outside === undefined) || last?.content === text) return false
  const id = randomUUID()
  await db.transaction().execute(async (trx) => {
    await trx
      .insertInto('versions')
      .values({
        id,
        document_id: documentId,
        created_at: at,
        content: text,
        outside: outside ?? null,
      })
      .execute()
    await referTo(trx, documentId, attachmentsIn(content))
    if (authors.length > 0)
      await trx
        .insertInto('version_authors')
        .values(
          authors.map((member, position) => ({
            version_id: id,
            position,
            member_id: member,
            agent: null,
          })),
        )
        .execute()
  })
  return true
}
