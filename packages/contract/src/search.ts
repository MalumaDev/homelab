// Search (FR-F-01 to FR-F-04): words and filters in, the documents a member may read out, the most relevant first,
// each with where it is, when it last changed, whether it is archived, and a passage with the words found marked.
import { z } from 'zod'

export const searchQuery = z.object({
  words: z.string().max(200).optional(),
  // Part of a title, as the palette asks (FR-F-08).
  title: z.string().max(200).optional(),
  collection: z.string().optional(),
  tag: z.string().optional(),
  mine: z.enum(['true', 'false']).optional(),
})

// A passage as pieces of text, those whose words were searched marked: the client draws the marks, never HTML.
export const passagePiece = z.object({ text: z.string(), marked: z.boolean() }).readonly()

export const searchResult = z
  .object({
    id: z.string(),
    title: z.string(),
    titleMarked: z.array(passagePiece).readonly(),
    collection: z.object({ id: z.string(), name: z.string() }).readonly(),
    updatedAt: z.string(),
    archived: z.boolean(),
    passage: z.array(passagePiece).readonly(),
  })
  .readonly()

export const searchResults = z.object({ results: z.array(searchResult).readonly() })

export type SearchQuery = z.infer<typeof searchQuery>
export type PassagePiece = z.infer<typeof passagePiece>
export type SearchResult = z.infer<typeof searchResult>
export type SearchResults = z.infer<typeof searchResults>
