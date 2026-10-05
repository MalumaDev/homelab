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
