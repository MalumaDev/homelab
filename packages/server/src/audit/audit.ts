// The one audit writer: a change and its entry commit together, or neither does (components.md rule 4;
// FR-D-08, FR-D-09).
import type { Kysely, Transaction } from 'kysely'
import type { DB } from '../storage/database-types.ts'

export interface AuditEntry {
  // A member, or an agent (its token) with the member it acts for (FR-D-08, CON-009).
  readonly actor: { readonly member: string; readonly agent?: string }
  readonly action: string
  readonly target: { readonly kind: string; readonly id: string }
  readonly outcome: 'done' | 'refused' | 'failed'
}

// Who acts: a member, or the agent of their token with them (FR-G-09).
export const actorOf = (member: {
  readonly id: string
  readonly agent?: { readonly name: string }
}): AuditEntry['actor'] =>
  member.agent === undefined
    ? { member: member.id }
    : { member: member.id, agent: member.agent.name }

// The entries older than the retention removed, the only removal the audit's triggers let through (FR-D-10,
// AC-D-10-2): the gate opened to the cutoff, the entries before it deleted and the gate closed, in one
// transaction. With no retention set, nothing is removed. How many went.
export const removeExpired = async (
  db: Kysely<DB>,
  days: number | undefined,
  now: () => Date,
): Promise<number> => {
  if (days === undefined) return 0
  const cutoff = new Date(now().getTime() - days * 86_400_000).toISOString()
  return db.transaction().execute(async (trx) => {
    await trx.updateTable('audit_purge').set({ cutoff }).where('id', '=', 1).execute()
    const removed = await trx.deleteFrom('audit').where('at', '<', cutoff).executeTakeFirst()
    await trx.updateTable('audit_purge').set({ cutoff: null }).where('id', '=', 1).execute()
    return Number(removed.numDeletedRows)
  })
}

// Identifiers and names only, by construction: no content, secret or token value (FR-D-08).
export const withAudit = async <Result>(
  db: Kysely<DB>,
  change: (trx: Transaction<DB>) => Promise<Result>,
  describe: (result: Result) => AuditEntry,
  now: () => Date = () => new Date(),
): Promise<Result> =>
  db.transaction().execute(async (trx) => {
    const result = await change(trx)
    const entry = describe(result)
    await trx
      .insertInto('audit')
      .values({
        at: now().toISOString(),
        actor_member: entry.actor.member,
        actor_agent: entry.actor.agent ?? null,
        action: entry.action,
        target_kind: entry.target.kind,
        target_id: entry.target.id,
        outcome: entry.outcome,
      })
      .execute()
    return result
  })
