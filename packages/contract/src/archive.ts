// A collection's archive (FR-B-13, FR-B-14, decision-19): what an import did, each file it skipped and why.
import { z } from 'zod'

export const importResult = z.object({
  imported: z.number().int(),
  skipped: z
    .array(
      z.object({
        path: z.string(),
        // Its name taken beside it; under a document the member may not edit; under a folder the archive
        // and the collection both lack; or front matter that could not be read.
        reason: z.enum(['name_taken', 'not_editable', 'no_parent', 'front_matter']),
      }),
    )
    .readonly(),
})

export type ImportResult = z.infer<typeof importResult>
