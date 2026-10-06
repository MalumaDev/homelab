// Collections and documents (FR-B-01, FR-B-04, FR-B-16).
import { z } from 'zod'

const title = z.string().trim().min(1).max(200)

export const collection = z.object({
  id: z.string(),
  name: z.string(),
  // Personal collections belong to their owner; shared ones are made by administrators (FR-B-16).
  kind: z.enum(['personal', 'shared']),
  // Git storage arrives with S3 (FR-B-02).
  storage: z.literal('database'),
})

export const newCollection = z.object({
  name: title,
  kind: z.enum(['personal', 'shared']),
})

export const collections = z.object({ collections: z.array(collection) })

export const documentSummary = z.object({ id: z.string(), title: z.string() })

export const documents = z.object({ documents: z.array(documentSummary) })

export const document = z.object({
  id: z.string(),
  collectionId: z.string(),
  title: z.string(),
  body: z.string(),
  createdAt: z.iso.datetime(),
})

export const newDocument = z.object({ title })

export type Collection = z.infer<typeof collection>
export type Collections = z.infer<typeof collections>
export type NewCollection = z.input<typeof newCollection>
export type DocumentSummary = z.infer<typeof documentSummary>
export type Documents = z.infer<typeof documents>
export type Document = z.infer<typeof document>
export type NewDocument = z.input<typeof newDocument>
