// Who is signed in (FR-A-03, FR-A-06).
import { z } from 'zod'

// The languages the interface ships; English is the default (FR-G-13, CON-007).
export const language = z.enum(['en', 'it'])

// A light or dark interface, or the setting of the member's device, the default (FR-F-12).
export const theme = z.enum(['light', 'dark', 'device'])

export const me = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().nullable(),
  isAdmin: z.boolean(),
  language,
  theme,
})

export const languageChoice = z.object({ language })
export const themeChoice = z.object({ theme })

// Members by name or e-mail address and groups by name, for the fields that name who gets a role or a permission (FR-A-07).
export const directoryQuery = z.object({ q: z.string().trim().min(1).max(100) })

export const directory = z.object({
  members: z.array(z.object({ id: z.string(), name: z.string(), email: z.string().nullable() })),
  groups: z.array(z.string()),
})

export type Me = z.infer<typeof me>
export type Language = z.infer<typeof language>
export type Theme = z.infer<typeof theme>
export type Directory = z.infer<typeof directory>
