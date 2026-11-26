// A member's personal tokens for agents (FR-G-10): a name, read access by default or read and write, an optional
// date after which it is refused, and when it was last used; the token itself shown once, when made.
import { z } from 'zod'

export const tokenAccess = z.enum(['read', 'write'])

export const newToken = z.object({
  // It names the agent in versions and the audit (FR-G-09).
  name: z.string().trim().min(1).max(100),
  access: tokenAccess.default('read'),
  expiresAt: z.iso.datetime().optional(),
})

export const tokenSummary = z.object({
  id: z.string(),
  name: z.string(),
  access: tokenAccess,
  createdAt: z.string(),
  expiresAt: z.string().nullable(),
  lastUsedAt: z.string().nullable(),
})

export const tokenList = z.object({ tokens: z.array(tokenSummary).readonly() })

// Only here, once: the system keeps its hash.
export const madeToken = tokenSummary.extend({ token: z.string() })

export type TokenSummary = z.infer<typeof tokenSummary>
