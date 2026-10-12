// A document as the editor stores it (decision-21 point 2): its JSON, read by the share page and the export to
// draw it (FR-B-24, decision-24). Loose: its nodes are the editor schema's, checked there.
import { z } from 'zod'

export const documentContent = z.looseObject({ type: z.string() })

export type DocumentContent = z.infer<typeof documentContent>
