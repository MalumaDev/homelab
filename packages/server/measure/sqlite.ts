// Compares better-sqlite3 with node:sqlite on the running Node (decision-11 point 8).
// `pnpm --filter @homelab/server exec node measure/sqlite.ts`; results are in the S1 plan.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import Database from 'better-sqlite3'

interface Driver {
  readonly exec: (sql: string) => void
  readonly run: (sql: string, ...params: readonly (string | number)[]) => void
  readonly get: (sql: string, ...params: readonly (string | number)[]) => unknown
  readonly all: (sql: string, ...params: readonly (string | number)[]) => readonly unknown[]
  readonly close: () => void
}

const better = (file: string): Driver => {
  const db = new Database(file)
  return {
    exec: (sql) => {
      db.exec(sql)
    },
    run: (sql, ...p) => {
      db.prepare(sql).run(...p)
    },
    get: (sql, ...p) => db.prepare(sql).get(...p),
    all: (sql, ...p) => db.prepare(sql).all(...p),
    close: () => {
      db.close()
    },
  }
}

const builtin = (file: string): Driver => {
  const db = new DatabaseSync(file)
  return {
    exec: (sql) => {
      db.exec(sql)
    },
    run: (sql, ...p) => {
      db.prepare(sql).run(...p)
    },
    get: (sql, ...p) => db.prepare(sql).get(...p),
    all: (sql, ...p) => db.prepare(sql).all(...p),
    close: () => {
      db.close()
    },
  }
}

// 2000 synthetic words, each in about 2.5% of the documents.
const words = Array.from({ length: 2000 }, (_, i) => `w${i}`)
const pick = (seed: number): string => words[(seed * 2_654_435_761) % words.length] ?? ''
const ROWS = 20_000

const measure = (name: string, open: (file: string) => Driver): void => {
  const dir = mkdtempSync(join(tmpdir(), 'homelab-measure-'))
  const db = open(join(dir, 'm.db'))
  db.exec('pragma journal_mode = WAL; pragma synchronous = FULL')
  db.exec('create table docs (id text primary key, title text not null, body text not null)')
  db.exec("create virtual table docs_fts using fts5(title, body, content='docs')")
  const time = (label: string, work: () => void): void => {
    const start = performance.now()
    work()
    console.log(
      `${name.padEnd(15)} ${label.padEnd(28)} ${(performance.now() - start).toFixed(0)} ms`,
    )
  }
  time(`insert ${ROWS} in 1 transaction`, () => {
    db.exec('begin')
    for (let i = 0; i < ROWS; i++) {
      const body = Array.from({ length: 50 }, (_, j) => pick(i * 50 + j)).join(' ')
      db.run('insert into docs values (?, ?, ?)', `doc-${i}`, `title ${i}`, body)
      db.run(
        'insert into docs_fts (rowid, title, body) values (?, ?, ?)',
        i + 1,
        `title ${i}`,
        body,
      )
    }
    db.exec('commit')
  })
  time(`${ROWS} point reads`, () => {
    for (let i = 0; i < ROWS; i++) db.get('select * from docs where id = ?', `doc-${i}`)
  })
  time('1000 FTS5 searches, top 20', () => {
    for (let i = 0; i < 1000; i++) {
      db.all('select rowid from docs_fts where docs_fts match ? order by rank limit 20', pick(i))
    }
  })
  time('1000 single-row commits', () => {
    for (let i = 0; i < 1000; i++)
      db.run('update docs set title = ? where id = ?', `t${i}`, `doc-${i}`)
  })
  db.close()
  rmSync(dir, { recursive: true, force: true })
}

console.log(`Node ${process.versions.node}`)
measure('better-sqlite3', better)
measure('node:sqlite', builtin)
