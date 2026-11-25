// Members and their groups as administrators see them (FR-G-11): the groups the provider last reported at sign-in,
// read only; the provider is where they change.
import { z } from 'zod'
import { newPassword, username } from './identity.ts'

export const adminMember = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().nullable(),
  groups: z.array(z.string()).readonly(),
  lastSignInAt: z.string(),
  // In the administrators' group, from the provider or given to a local account.
  isAdmin: z.boolean(),
  // A local account's username and state; none for a member of the provider (FR-A-21, FR-A-24).
  account: z
    .object({ username: z.string(), disabled: z.boolean(), paused: z.boolean() })
    .readonly()
    .nullable(),
})

// A group with its members' names, as reported at their last sign-in.
export const adminGroup = z.object({ name: z.string(), members: z.array(z.string()).readonly() })

export const adminMembers = z.object({
  members: z.array(adminMember).readonly(),
  groups: z.array(adminGroup).readonly(),
})

// A local account made by an administrator, with a temporary password (FR-A-21, FR-A-22).
const accountName = z.string().trim().min(1).max(200)
const accountGroups = z.array(z.string().trim().min(1).max(200)).max(50).readonly()
export const newAccount = z.object({
  username,
  name: accountName,
  groups: accountGroups,
  password: newPassword,
})
// Its name and groups changed; the groups at its next sign-in (FR-A-03).
export const accountChange = z.object({ name: accountName, groups: accountGroups })
export const accountDisabled = z.object({ disabled: z.boolean() })
// A temporary password for a forgotten one (FR-A-22).
export const temporaryPassword = z.object({ password: newPassword })

export type AdminMember = z.infer<typeof adminMember>
export type AdminGroup = z.infer<typeof adminGroup>
export type AdminMembers = z.infer<typeof adminMembers>
