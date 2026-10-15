import { sql } from 'kysely'
import { describe, expect, test } from 'vitest'
import { database, start, unreachable } from '../test/app.ts'
import { eventually } from '../test/collab.ts'
import { removeExpired, withAudit } from './audit.ts'

const at = new Date('2026-10-05T10:00:00.000Z')

const thingsTable = async (db: Awaited<ReturnType<typeof database>>): Promise<void> => {
  await sql`create table things (id text primary key)`.execute(db)
}

const things = async (db: Awaited<ReturnType<typeof database>>): Promise<unknown[]> =>
  (await sql<{ id: string }>`select id from things`.execute(db)).rows

describe('the audit writer', () => {
  test('AC-D-08-1 an entry for an agent holds time, agent, member, action, target and outcome only', async () => {
    const db = await database()
    await thingsTable(db)
    await withAudit(
      db,
      async (trx) => {
        await sql`insert into things values ('t1')`.execute(trx)
        return 't1'
      },
      (id) => ({
        actor: { member: 'member-1', agent: 'token-1' },
        action: 'document.create',
        target: { kind: 'document', id },
        outcome: 'done',
      }),
      () => at,
    )
    const rows = await db.selectFrom('audit').selectAll().execute()
    expect(rows).toEqual([
      {
        id: 1,
        at: '2026-10-05T10:00:00.000Z',
        actor_member: 'member-1',
        actor_agent: 'token-1',
        action: 'document.create',
        target_kind: 'document',
        target_id: 't1',
        outcome: 'done',
      },
    ])
  })

  test('FR-D-09 a change whose audit entry cannot be written is not carried out', async () => {
    const db = await database()
    await thingsTable(db)
    await sql`drop table audit`.execute(db)
    await expect(
      withAudit(
        db,
        async (trx) => {
          await sql`insert into things values ('t1')`.execute(trx)
        },
        () => ({
          actor: { member: 'member-1' },
          action: 'document.create',
          target: { kind: 'document', id: 't1' },
          outcome: 'done',
        }),
      ),
    ).rejects.toThrow()
    expect(await things(db)).toEqual([])
  })

  test('AC-D-10-1 an audit entry cannot be changed or deleted', async () => {
    const db = await database()
    await withAudit(
      db,
      async () => {},
      () => ({
        actor: { member: 'admin-1' },
        action: 'collection.create',
        target: { kind: 'collection', id: 'c1' },
        outcome: 'done',
      }),
    )
    await expect(sql`update audit set action = 'forged'`.execute(db)).rejects.toThrow(/append-only/)
    await expect(sql`delete from audit`.execute(db)).rejects.toThrow(/append-only/)
    expect(await db.selectFrom('audit').select('action').execute()).toEqual([
      { action: 'collection.create' },
    ])
  })

  test('AC-D-10-1 an entry cannot be overwritten with INSERT OR REPLACE either', async () => {
    const db = await database()
    await withAudit(
      db,
      async () => {},
      () => ({
        actor: { member: 'admin-1' },
        action: 'collection.create',
        target: { kind: 'collection', id: 'c1' },
        outcome: 'done',
      }),
    )
    const [first] = await db.selectFrom('audit').select('id').execute()
    await expect(
      sql`insert or replace into audit (id, at, actor_member, action, target_kind, target_id, outcome)
        values (${first?.id ?? 0}, 'now', 'forger', 'forged', 'x', 'x', 'done')`.execute(db),
    ).rejects.toThrow(/append-only/)
    expect(await db.selectFrom('audit').select('action').execute()).toEqual([
      { action: 'collection.create' },
    ])
  })
})

// Entries written some days before the tests' time, and the audit's actions in order.
const daysAgo = (days: number) => new Date(at.getTime() - days * 86_400_000).toISOString()
const written = async (db: Awaited<ReturnType<typeof database>>, ...ages: readonly number[]) => {
  for (const age of ages)
    await withAudit(
      db,
      async () => {},
      () => ({
        actor: { member: 'member-1' },
        action: `aged.${String(age)}`,
        target: { kind: 'document', id: 'd1' },
        outcome: 'done',
      }),
      () => new Date(daysAgo(age)),
    )
}
const actions = async (db: Awaited<ReturnType<typeof database>>) =>
  (await db.selectFrom('audit').select('action').orderBy('id').execute()).map((row) => row.action)

// The audit kept for the configured retention (FR-D-10, AC-D-10-2): once a day the entries older than it go,
// and no other; with none set, every entry stays.
describe('the audit’s retention', () => {
  test('AC-D-10-2 with a retention of 30 days, entries 40 days old go and 20 days old stay', async () => {
    const db = await database()
    await written(db, 40, 20)
    expect(await removeExpired(db, 30, () => at)).toBe(1)
    expect(await actions(db)).toEqual(['aged.20'])
  })

  test('AC-D-10-2 with no retention set, every entry stays', async () => {
    const db = await database()
    await written(db, 4000, 20)
    expect(await removeExpired(db, undefined, () => at)).toBe(0)
    expect(await actions(db)).toEqual(['aged.4000', 'aged.20'])
  })

  test('AC-D-10-2 outside the daily removal, no entry is deleted, old or new, tried directly with SQL', async () => {
    const db = await database()
    await written(db, 40, 20)
    await expect(sql`delete from audit`.execute(db)).rejects.toThrow(/append-only/)
    await removeExpired(db, 30, () => at)
    // Even with the gate opened by hand to the cutoff, an entry within the retention is refused.
    await expect(
      sql`update audit_purge set cutoff = ${daysAgo(30)}`
        .execute(db)
        .then(async () => sql`delete from audit`.execute(db)),
    ).rejects.toThrow(/append-only/)
    expect(await actions(db)).toEqual(['aged.20'])
  })

  test('AC-D-10-2 the server removes the expired entries when it starts, with the retention it is given', async () => {
    const { server, db } = await start(
      unreachable,
      { HOMELAB_AUDIT_RETENTION_DAYS: '30' },
      () => at,
    )
    await written(db, 40, 20)
    await server.ready()
    await eventually(async () => (await actions(db)).length === 1)
    expect(await actions(db)).toEqual(['aged.20'])
  })
})
