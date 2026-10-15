// The audit as administrators read it (FR-D-11): its entries newest first, filtered by actor (a member, or an
// agent by its token), document, action and dates, a page at a time; the same filters for its CSV export.
import { z } from 'zod'

export const auditFilters = z.object({
  member: z.string().optional(),
  agent: z.string().optional(),
  document: z.string().optional(),
  action: z.string().optional(),
  from: z.iso.datetime().optional(),
  to: z.iso.datetime().optional(),
})

// A page: the entries before an entry's number, newest first.
export const auditPage = auditFilters.extend({
  before: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(500).default(100),
})

export const auditEntry = z
  .object({
    id: z.number().int(),
    at: z.string(),
    actor: z.object({ id: z.string(), name: z.string() }).readonly(),
    agent: z.string().nullable(),
    action: z.string(),
    // A document's title or a collection's name while it exists; nothing once it is gone.
    target: z.object({ kind: z.string(), id: z.string(), title: z.string().nullable() }).readonly(),
    outcome: z.string(),
  })
  .readonly()

// `next`: where the following page starts, or nothing when this one is the last.
export const auditList = z.object({
  entries: z.array(auditEntry).readonly(),
  next: z.number().int().nullable(),
})

export type AuditFilters = z.infer<typeof auditFilters>
export type AuditEntry = z.infer<typeof auditEntry>
export type AuditList = z.infer<typeof auditList>
