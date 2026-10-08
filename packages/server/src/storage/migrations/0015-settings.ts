// The workspace's settings, one row (FR-B-20: emoji icons, off by default); later settings add columns.
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const settings: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .createTable('settings')
      .addColumn('id', 'integer', (column) => column.primaryKey().check(sql`id = 1`))
      .addColumn('emoji', 'integer', (column) => column.notNull().defaultTo(0))
      .execute()
    await sql`insert into settings (id) values (1)`.execute(db)
  },
}
