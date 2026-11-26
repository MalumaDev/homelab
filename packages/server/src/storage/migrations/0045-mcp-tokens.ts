// Personal tokens for agents (FR-G-10, decision-7): their member, a name unique among the member's tokens that names
// the agent in versions and the audit, only the token's SHA-256, whether it only reads or also writes, an optional
// date after which it is refused, its last use, and when it was revoked; a revoked token is kept, never used again.
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const mcpTokens: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .createTable('mcp_tokens')
      .addColumn('id', 'text', (column) => column.primaryKey().notNull())
      .addColumn('member_id', 'text', (column) =>
        column.notNull().references('members.id').onDelete('cascade'),
      )
      .addColumn('name', 'text', (column) => column.notNull())
      .addColumn('token_hash', 'text', (column) => column.notNull().unique())
      .addColumn('access', 'text', (column) => column.notNull())
      .addColumn('created_at', 'text', (column) => column.notNull())
      .addColumn('expires_at', 'text')
      .addColumn('last_used_at', 'text')
      .addColumn('revoked_at', 'text')
      .execute()
    await db.schema
      .createIndex('mcp_tokens_member_name')
      .on('mcp_tokens')
      .columns(['member_id', 'name'])
      .unique()
      .where(sql.ref('revoked_at'), 'is', null)
      .execute()
  },
}
