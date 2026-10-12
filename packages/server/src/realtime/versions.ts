// A document's versions while it is edited in real time (FR-D-01, FR-D-02): one at most every interval and
// one when the last participant leaves, each only when something changed since the one before, by whoever
// made the last change; the editor's JSON kept as it was. S4 reads, compares and restores them.
import { randomUUID } from 'node:crypto'
import type { JSONContent } from '@tiptap/core'
import type { Kysely } from 'kysely'
import type { DB } from '../storage/database-types.ts'

export const recordVersion = async (
  db: Kysely<DB>,
  documentId: string,
  content: JSONContent,
  authorMember: string,
  at: string,
): Promise<boolean> => {
  const text = JSON.stringify(content)
  const last = await db
    .selectFrom('versions')
    .select('content')
    .where('document_id', '=', documentId)
    .orderBy('created_at', 'desc')
    .executeTakeFirst()
  if (last?.content === text) return false
  await db
    .insertInto('versions')
    .values({
      id: randomUUID(),
      document_id: documentId,
      author_member: authorMember,
      author_agent: null,
      created_at: at,
      content: text,
    })
    .execute()
  return true
}
