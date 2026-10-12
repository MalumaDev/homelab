// Attachments (FR-C-10, decision-22): an upload's answer, and a document's cover.
import { z } from 'zod'

export const attachmentName = z.object({ name: z.string().trim().min(1).max(255) })

export const attachment = z.object({
  id: z.string(),
  name: z.string(),
  // As the server found it: an image shown in the text, or a file offered for download.
  kind: z.enum(['image', 'file']),
  type: z.string(),
  size: z.number().int(),
})

export const coverChoice = z.object({ attachmentId: z.string().nullable() })

export type Attachment = z.infer<typeof attachment>
