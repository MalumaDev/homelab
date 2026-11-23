// Members' own git credentials (FR-G-18): an HTTPS token or an SSH key, named, its value sealed (decision-28
// point 7); shared with members and groups its owner chooses, with no one by default.
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const gitCredentials: Migration = {
  up: async (db: Kysely<unknown>) => {
    await db.schema
      .createTable('git_credentials')
      .addColumn('id', 'text', (column) => column.primaryKey().notNull())
      .addColumn('owner_id', 'text', (column) => column.notNull().references('members.id'))
      .addColumn('name', 'text', (column) => column.notNull())
      .addColumn('kind', 'text', (column) => column.notNull().check(sql`kind in ('token', 'ssh')`))
      // The user name sent with a token, for hosts that check it; not a secret.
      .addColumn('user_name', 'text')
      .addColumn('sealed', 'text', (column) => column.notNull())
      .addColumn('created_at', 'text', (column) => column.notNull())
      .execute()
    await db.schema
      .createIndex('git_credentials_owner')
      .on('git_credentials')
      .column('owner_id')
      .execute()
    await db.schema
      .createTable('git_credential_shares')
      .addColumn('credential_id', 'text', (column) =>
        column.notNull().references('git_credentials.id').onDelete('cascade'),
      )
      .addColumn('subject_kind', 'text', (column) =>
        column.notNull().check(sql`subject_kind in ('member', 'group')`),
      )
      .addColumn('subject', 'text', (column) => column.notNull())
      .addPrimaryKeyConstraint('git_credential_shares_pk', [
        'credential_id',
        'subject_kind',
        'subject',
      ])
      .execute()
  },
}
