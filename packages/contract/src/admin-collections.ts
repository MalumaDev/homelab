// The shared collections as administrators see them (FR-G-12): each with its storage, its collection administrators
// and how many documents it holds. Personal collections are never listed: an administrator reaches one only through
// emergency access (FR-A-20).
import { z } from 'zod'
import { subjectView } from './content.ts'

export const adminCollection = z.object({
  id: z.string(),
  name: z.string(),
  storage: z.enum(['database', 'git']),
  // None means the system's administrators look after it (FR-A-07).
  admins: z.array(subjectView).readonly(),
  // Its active documents, templates aside.
  documents: z.number().int(),
})

export const adminCollections = z.object({ collections: z.array(adminCollection).readonly() })

export type AdminCollection = z.infer<typeof adminCollection>
export type AdminCollections = z.infer<typeof adminCollections>
