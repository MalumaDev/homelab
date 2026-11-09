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
