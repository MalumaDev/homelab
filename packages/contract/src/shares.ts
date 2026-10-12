// Public share links (FR-A-15 to FR-A-18; interfaces.md, shares).
import { z } from 'zod'
import { documentContent } from './document-content.ts'

// A document's live link, for whoever may edit it; the token is the secret of the address `/s/<token>`.
export const shareLink = z.object({
  id: z.string(),
  token: z.string(),
  createdAt: z.string(),
  views: z.number().int().min(0),
})

// A document's live link, or none, for an editor (FR-A-15).
export const documentShare = z.object({ link: shareLink.nullable() })

// The links a member may see: theirs, their collections' if they administer them, all for an
// administrator (FR-A-18).
export const shareList = z.object({
  shares: z.array(
    z.object({
      id: z.string(),
      documentId: z.string(),
      documentTitle: z.string(),
      collectionId: z.string(),
      createdBy: z.string(),
      createdAt: z.string(),
      views: z.number().int().min(0),
    }),
  ),
})

// What a link shows without a session: the title and the content, nothing else (FR-A-16).
// The document drawn on the share page from its JSON (FR-B-24); its markdown kept for what reads text.
export const sharedDocument = z.object({
  title: z.string(),
  body: z.string(),
  content: documentContent,
})

export type ShareLink = z.infer<typeof shareLink>
export type ShareList = z.infer<typeof shareList>
export type DocumentShare = z.infer<typeof documentShare>
export type SharedDocument = z.infer<typeof sharedDocument>
