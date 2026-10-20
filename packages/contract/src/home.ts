// A member's home (FR-E-12, FR-E-13): their pinned documents, the 30 they viewed most recently and the 30 they
// created most recently, each only while they may read it, with where it is.
import { z } from 'zod'
import { icon } from './icons.ts'

export const homeDocument = z
  .object({
    id: z.string(),
    title: z.string(),
    icon: icon.nullable(),
    collection: z.object({ id: z.string(), name: z.string() }).readonly(),
  })
  .readonly()

export const home = z.object({
  pinned: z.array(homeDocument).readonly(),
  recent: z.array(homeDocument).readonly(),
  created: z.array(homeDocument).readonly(),
})

export const pin = z.object({ pinned: z.boolean() })

export type HomeDocument = z.infer<typeof homeDocument>
export type Home = z.infer<typeof home>
export type Pin = z.infer<typeof pin>
