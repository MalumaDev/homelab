// A document's history (FR-D-01 to FR-D-05): its versions newest first, each numbered from the first, with its
// date and authors (a member, an agent with its member from S8, or whoever changed it outside a git
// collection's files), and the version a restore came from; and one version's content.
import { z } from 'zod'
import { documentContent } from './document-content.ts'

export const versionAuthor = z.object({ name: z.string(), agent: z.string().nullable() }).readonly()

const summaryFields = {
  id: z.string(),
  number: z.number().int().min(1),
  createdAt: z.string(),
  authors: z.array(versionAuthor).readonly(),
  outside: z.string().nullable(),
  restoredFrom: z.number().int().min(1).nullable(),
}

export const versionSummary = z.object(summaryFields).readonly()

export const versionList = z.object({ versions: z.array(versionSummary).readonly() })

// A page of the history: the versions before a number, newest first.
export const versionPage = z.object({
  before: z.coerce.number().int().min(2).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
})

export const version = z.object({ ...summaryFields, content: documentContent }).readonly()

export type VersionSummary = z.infer<typeof versionSummary>
export type VersionList = z.infer<typeof versionList>
export type Version = z.infer<typeof version>
