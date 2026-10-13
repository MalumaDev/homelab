// Overlaps (FR-C-06; decision-25 point 11): where a change made outside a git collection's files and a change
// made in the system touched the same words, the blocks as they were (base), as the system had them (ours) and
// as they came in (theirs), each the editor's JSON, with the commit that brought them.
import { z } from 'zod'
import { documentContent } from './document-content.ts'

const blocks = z.array(documentContent)

export const overlap = z.object({
  id: z.string(),
  commit: z.string(),
  base: blocks,
  ours: blocks,
  theirs: blocks,
  createdAt: z.string(),
})

export const overlaps = z.object({ overlaps: z.array(overlap) })

export type Overlap = z.infer<typeof overlap>
