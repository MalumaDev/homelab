// A binding's agents' files (FR-G-15): whether the system writes an MCP client configuration and an instructions
// file into its bound folder; off by default.
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const agentFiles: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .alterTable('git_bindings')
      .addColumn('agent_files', 'integer', (column) => column.notNull().defaultTo(sql`0`))
      .execute()
  },
}
