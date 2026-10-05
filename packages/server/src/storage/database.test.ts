import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'
import { afterEach, describe, expect, test } from 'vitest'
import { DatabaseNewerError, migrate, openDatabase } from './database.ts'

const opened: { readonly destroy: () => Promise<void> }[] = []
const dirs: string[] = []
afterEach(async () => {
  for (const db of opened.splice(0)) await db.destroy()
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

const fresh = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'homelab-db-'))
  dirs.push(dir)
  return join(dir, 'homelab.db')
}

const open = (file: string) => {
  const db = openDatabase(file)
  opened.push(db)
  return db
}

const table = (name: string): Migration => ({
  up: async (db) => {
    await db.schema
      .createTable(name)
      .addColumn('id', 'text', (column) => column.primaryKey())
      .execute()
  },
})

const tables = async <Schema>(db: Kysely<Schema>): Promise<string[]> => {
  const rows = await sql<{
    name: string
  }>`select name from sqlite_master where type = 'table' and name not like 'kysely_%'`.execute(db)
  return rows.rows.map((row) => row.name)
}

const first = (result: { readonly rows: readonly unknown[] }): unknown =>
  Object.values(result.rows[0] ?? {})[0]

describe('the database', () => {
  test('opens with WAL, synchronous commits, foreign keys and a busy timeout', async () => {
    const db = open(fresh())
    expect(first(await sql`pragma journal_mode`.execute(db))).toBe('wal')
    expect(first(await sql`pragma synchronous`.execute(db))).toBe(2)
    expect(first(await sql`pragma foreign_keys`.execute(db))).toBe(1)
    expect(first(await sql`pragma busy_timeout`.execute(db))).toBe(5000)
  })

  test('applies the pending migrations in order', async () => {
    const db = open(fresh())
    await migrate(db, { '0001-first': table('first') })
    await migrate(db, { '0001-first': table('first'), '0002-second': table('second') })
    expect((await tables(db)).toSorted()).toEqual(['first', 'second'])
  })

  test('a migration that fails leaves nothing behind', async () => {
    const db = open(fresh())
    const failing: Migration = {
      up: async (trx) => {
        await table('half').up(trx)
        throw new Error('the migration fails half-way')
      },
    }
    await expect(migrate(db, { '0001-failing': failing })).rejects.toThrow(/half-way/)
    expect(await tables(db)).toEqual([])
  })

  test('refuses a database written by a newer release, naming the unknown migration', async () => {
    const file = fresh()
    await migrate(open(file), { '0001-first': table('first'), '0002-newer': table('newer') })
    await expect(migrate(open(file), { '0001-first': table('first') })).rejects.toThrow(
      DatabaseNewerError,
    )
    await expect(migrate(open(file), { '0001-first': table('first') })).rejects.toThrow(
      /0002-newer/,
    )
  })
})
