// The system database: SQLite through Kysely, opened with durable settings and migrated at start
// (decision-3, decision-11).
import Database from 'better-sqlite3'
import { Kysely, SqliteDialect } from 'kysely'
import { Migrator, type Migration } from 'kysely/migration'
import type { DB } from './database-types.ts'

export class DatabaseNewerError extends Error {}

export const openDatabase = <Schema = DB>(file: string): Kysely<Schema> => {
  const database = new Database(file)
  database.pragma('journal_mode = WAL')
  database.pragma('synchronous = FULL') // a confirmed change survives a power cut (NFR-030)
  database.pragma('foreign_keys = ON')
  database.pragma('busy_timeout = 5000')
  return new Kysely<Schema>({ dialect: new SqliteDialect({ database }) })
}

// Kysely runs SQLite migrations outside a transaction (its adapter declares no transactional DDL),
// so each one gets its own: a failed migration leaves nothing behind (decision-11 point 2).
const inTransaction = (migration: Migration): Migration => ({
  up: async (db) => {
    await db.transaction().execute(async (trx) => migration.up(trx))
  },
})

export const migrate = async <Schema>(
  db: Kysely<Schema>,
  migrations: Readonly<Record<string, Migration>>,
): Promise<void> => {
  const wrapped = Object.fromEntries(
    Object.entries(migrations).map(([name, migration]) => [name, inTransaction(migration)]),
  )
  const migrator = new Migrator({
    db,
    provider: { getMigrations: async () => Promise.resolve(wrapped) },
  })
  const { error } = await migrator.migrateToLatest()
  if (error === undefined) return
  const message = error instanceof Error ? error.message : ''
  const unknown = /previously executed migration (\S+) is missing/.exec(message)
  if (unknown) {
    throw new DatabaseNewerError(
      `The database was written by a newer release: it records migration ${unknown[1]}, which this release does not know. Install that release or a later one.`,
    )
  }
  throw error instanceof Error ? error : new Error('a migration failed', { cause: error })
}
