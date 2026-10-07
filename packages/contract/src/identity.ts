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

export type Me = z.infer<typeof me>
export type Language = z.infer<typeof language>
export type Theme = z.infer<typeof theme>
