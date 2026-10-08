// Tags on documents (FR-B-10): free short texts, kept trimmed and in lower case, each in one of eight hues.
import { z } from 'zod'

export const hue = z.enum(['gray', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple'])

// A tag as it shows: its name and its colour.
export const tag = z.object({ name: z.string(), hue })

export const tagName = z
  .string()
  .transform((name) => name.trim().replaceAll(/\s+/g, ' ').toLowerCase())
  .pipe(z.string().min(1).max(40))

// A document's tags, replaced as a whole.
export const documentTags = z.object({ tags: z.array(tagName).max(20).readonly() })

// The tags in use on the documents a member may read, with how many carry each.
export const tagList = z.object({
  tags: z.array(tag.extend({ documents: z.number().int().min(1) })),
})

export const tagColour = z.object({ hue })

export type Hue = z.infer<typeof hue>
export type Tag = z.infer<typeof tag>
export type TagList = z.infer<typeof tagList>
