// Who is signed in (FR-A-03, FR-A-06).
import { z } from 'zod'

// The languages the interface ships; English is the default (FR-G-13, CON-007).
export const language = z.enum(['en', 'it'])

// A light or dark interface, or the setting of the member's device, the default (FR-F-12).
export const theme = z.enum(['light', 'dark', 'device'])

// Long titles in the tree: cut and scrolled when pointed at, the default, or wrapped (FR-F-11).
export const titles = z.enum(['cut', 'wrap'])

// A comfortable layout, the default, or a compact one (FR-F-10).
export const density = z.enum(['comfortable', 'compact'])

export const me = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().nullable(),
  isAdmin: z.boolean(),
  // A temporary password to change before anything else (FR-A-22).
  mustChangePassword: z.boolean(),
  // A local account's member, who may change their own password (FR-A-22).
  hasPassword: z.boolean(),
  language,
  theme,
  titles,
  density,
})

export const languageChoice = z.object({ language })
export const themeChoice = z.object({ theme })

export const titlesChoice = z.object({ titles })
export const densityChoice = z.object({ density })

// Members by name or e-mail address and groups by name, for the fields that name who gets a role or a permission (FR-A-07).
// A local account's username: letters, digits, `.`, `_` and `-`, compared whatever its case (FR-A-21).
export const username = z.string().regex(/^[\p{L}\p{N}._-]{1,64}$/u)

// A local account's new password: 12 to 128 characters of any kind, counted as characters (FR-A-22, NIST SP
// 800-63B); never a rule on their kinds.
export const newPassword = z.string().refine(
  (value) => {
    const length = Array.from(value.normalize('NFC')).length
    return length >= 12 && length <= 128
  },
  { message: 'from 12 to 128 characters' },
)

// A sign-in with a local account; a password of any length the rule ever allowed, bounded (FR-A-24).
export const passwordSignIn = z.object({
  username: z.string().max(64),
  password: z.string().max(512),
})

// A member's own password changed, by giving the current one (FR-A-22).
export const passwordChange = z.object({ current: z.string().max(512), password: newPassword })

// The ways of signing in switched on, for the sign-in page to offer (FR-A-01, FR-A-02).
export const signInWays = z.object({ provider: z.boolean(), password: z.boolean() })
export type SignInWays = z.infer<typeof signInWays>

// What this installation offers the interface (FR-G-23, FR-G-25): local mode, and whether the computer's git can be
// used for git collections.
export const capabilities = z.object({
  local: z.boolean(),
  git: z.enum(['usable', 'missing', 'outdated']),
})
export type Capabilities = z.infer<typeof capabilities>

// Whether the first administrator is still to be made, and how (FR-A-23).
export const setupNeeded = z.object({ needed: z.boolean() })
export const firstAdministrator = z.object({
  code: z.string().max(64),
  username,
  name: z.string().trim().min(1).max(200),
  password: newPassword,
})

export const directoryQuery = z.object({ q: z.string().trim().min(1).max(100) })

export const directory = z.object({
  members: z
    .array(z.object({ id: z.string(), name: z.string(), email: z.string().nullable() }))
    .readonly(),
  groups: z.array(z.string()).readonly(),
})

export type Me = z.infer<typeof me>
export type Language = z.infer<typeof language>
export type Theme = z.infer<typeof theme>
export type Titles = z.infer<typeof titles>
export type Density = z.infer<typeof density>
export type Directory = z.infer<typeof directory>
