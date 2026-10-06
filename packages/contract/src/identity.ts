// Who is signed in (FR-A-03, FR-A-06).
import { z } from 'zod'

// The languages the interface ships; English is the default (FR-G-13, CON-007).
export const language = z.enum(['en', 'it'])

export const me = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().nullable(),
  isAdmin: z.boolean(),
  language,
})

export const languageChoice = z.object({ language })

export type Me = z.infer<typeof me>
export type Language = z.infer<typeof language>
