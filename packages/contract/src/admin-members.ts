// Members and their groups as administrators see them (FR-G-11): the groups the provider last reported at sign-in,
// read only; the provider is where they change.
import { z } from 'zod'

export const adminMember = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().nullable(),
  groups: z.array(z.string()).readonly(),
  lastSignInAt: z.string(),
  // In the provider's administrators' group.
  isAdmin: z.boolean(),
})

// A group with its members' names, as reported at their last sign-in.
export const adminGroup = z.object({ name: z.string(), members: z.array(z.string()).readonly() })

export const adminMembers = z.object({
  members: z.array(adminMember).readonly(),
  groups: z.array(adminGroup).readonly(),
})

export type AdminMember = z.infer<typeof adminMember>
export type AdminGroup = z.infer<typeof adminGroup>
export type AdminMembers = z.infer<typeof adminMembers>
