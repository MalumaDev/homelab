import { sql } from 'kysely'
import { describe, expect, test } from 'vitest'
import { database } from '../test/app.ts'
import { withAudit } from './audit.ts'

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
})
