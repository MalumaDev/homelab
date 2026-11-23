// The SSH hosts an administrator approved (FR-G-05): each key approved, by host, port and type, with its
// fingerprint, who approved it and when; the only known hosts of the connections to remotes (decision-28 point 6).
import type { Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const sshHosts: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .createTable('ssh_hosts')
      .addColumn('id', 'text', (column) => column.primaryKey().notNull())
      .addColumn('host', 'text', (column) => column.notNull())
      .addColumn('port', 'integer', (column) => column.notNull())
      .addColumn('key_type', 'text', (column) => column.notNull())
      .addColumn('public_key', 'text', (column) => column.notNull())
      .addColumn('fingerprint', 'text', (column) => column.notNull())
      .addColumn('approved_by', 'text', (column) => column.notNull().references('members.id'))
      .addColumn('approved_at', 'text', (column) => column.notNull())
      .execute()
    await db.schema
      .createIndex('ssh_hosts_key')
      .on('ssh_hosts')
      .columns(['host', 'port', 'key_type'])
      .unique()
      .execute()
  },
}
