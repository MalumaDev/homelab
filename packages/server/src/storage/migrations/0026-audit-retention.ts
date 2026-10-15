// The audit kept for the configured retention, and no entry removed or overwritten otherwise (FR-D-10,
// AC-D-10-1, AC-D-10-2; S4 step 8, the owner's choice of 2026-10-15): a one-row gate holds the cutoff only
// while the daily removal runs, in one transaction, and a deletion is let through only for an entry older than
// it. An INSERT OR REPLACE of an existing entry, which SQLite carries out without its delete triggers, is
// refused too (task-91.11).
import { sql, type Kysely } from 'kysely'
import type { Migration } from 'kysely/migration'

export const auditRetention: Migration = {
  up: async (db: Kysely<unknown>) => {
    await sql`create table audit_purge (id integer primary key check (id = 1), cutoff text)`.execute(
      db,
    )
    await sql`insert into audit_purge (id, cutoff) values (1, null)`.execute(db)
    await sql`drop trigger audit_no_delete`.execute(db)
    await sql`create trigger audit_no_delete before delete on audit
      when not exists (select 1 from audit_purge where cutoff is not null and old.at < cutoff)
      begin select raise(abort, 'the audit is append-only'); end`.execute(db)
    await sql`create trigger audit_no_replace before insert on audit
      when exists (select 1 from audit where id = new.id)
      begin select raise(abort, 'the audit is append-only'); end`.execute(db)
  },
}
