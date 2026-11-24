// The system's appearance (FR-G-16, FR-G-19): each theme's accent colour, the name shown, and the logo's type and
// when it was set (its file is in the data directory); none of them set, the interface's own.
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const appearance: Migration = {
  up: async (db: Kysely<unknown>) => {
    for (const column of ['name', 'accent_light', 'accent_dark', 'logo_type', 'logo_at'])
      await db.schema.alterTable('settings').addColumn(column, 'text').execute()
  },
}
