// The system database: SQLite through Kysely, opened with durable settings and migrated at start
// (decision-3, decision-11).
import Database from 'better-sqlite3'
import { Kysely, SqliteDialect } from 'kysely'
import { Migrator, type Migration } from 'kysely/migration'
import { folded } from '../search/words.ts'
import type { DB } from './database-types.ts'

export class DatabaseNewerError extends Error {}

// Each database's own connection, for the online backup made on it (NFR-031, decision-8 point 5).
const connections = new WeakMap<object, Database.Database>()

export const openDatabase = <Schema = DB>(file: string): Kysely<Schema> => {
  const database = new Database(file)
  database.pragma('journal_mode = WAL')
  database.pragma('synchronous = FULL') // a confirmed change survives a power cut (NFR-030)
  database.pragma('foreign_keys = ON')
  database.pragma('busy_timeout = 5000')
  // The query planner's statistics gathered where missing or stale, as SQLite advises at each open: without them
  // it reads a whole collection through its index rather than the documents asked for (S10 step 1).
  database.pragma('optimize = 0x10002')
  database.function('folded', { deterministic: true }, folding)
  const db = new Kysely<Schema>({ dialect: new SqliteDialect({ database }) })
  connections.set(db, database)
  return db
}

// The database copied to `file` through SQLite's online backup on its own connection: in steps, the server
// answering between them, and the server's own writes meanwhile carried into the copy rather than restarting it.
export const backupInto = async (db: object, file: string): Promise<void> => {
  const database = connections.get(db)
  if (database === undefined) throw new Error('not a database this server opened')
  await database.backup(file)
}

// Titles compared as the palette compares them, in SQL (FR-F-08).
const folding = (text: unknown): unknown => (typeof text === 'string' ? folded(text) : text)

// The database opened for reading only, as a search worker does (decision-32): it writes nothing, not even the
// statistics, and sees each write once committed (WAL).
export const openReader = (file: string): Kysely<DB> => {
  const database = new Database(file, { readonly: true, fileMustExist: true })
  database.pragma('query_only = ON')
  database.pragma('busy_timeout = 5000')
  database.function('folded', { deterministic: true }, folding)
  return new Kysely<DB>({ dialect: new SqliteDialect({ database }) })
}

// Kysely runs SQLite migrations outside a transaction (its adapter declares no transactional DDL),
// so each one gets its own: a failed migration leaves nothing behind (decision-11 point 2).
const inTransaction = (migration: Migration): Migration => ({
  up: async (db) => {
    await db.transaction().execute(async (trx) => migration.up(trx))
  },
})

// Whether this release upgrades the database: some migrations already ran, and some of this release's have not. A
// new database is no upgrade (decision-8 point 6).
export const upgrading = async <Schema>(
  db: Kysely<Schema>,
  migrations: Readonly<Record<string, Migration>>,
): Promise<boolean> => {
  const known = await new Migrator({
    db,
    provider: { getMigrations: async () => Promise.resolve(migrations) },
  }).getMigrations()
  const ran = known.filter((each) => each.executedAt !== undefined).length
  return ran > 0 && ran < known.length
}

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
