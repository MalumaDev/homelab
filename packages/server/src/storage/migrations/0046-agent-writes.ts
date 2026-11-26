// What an agent writes (FR-G-09, FR-G-22): a comment names the agent its member wrote it through, if one; a token
// lets its agent mention members only when its member allowed it when making it (off by default).
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const agentWrites: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema.alterTable('comments').addColumn('author_agent', 'text').execute()
    await db.schema
      .alterTable('mcp_tokens')
      .addColumn('mentions', 'integer', (column) => column.notNull().defaultTo(sql`0`))
      .execute()
  },
}
