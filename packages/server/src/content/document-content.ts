// A document's JSON as it is now: live where it is open in real time, newer than its stored copy until the
// next store; else as the editor stored it; or, for one never opened in the editor since it was written (S1
// and S2 documents, imports), made from its markdown as the editor would load it (decision-21 point 2).
import { documentContent, type DocumentContent } from '@homelab/contract/document-content'
import { fromMarkdown } from '@homelab/editor-schema/markdown'
import { fullProfile } from '@homelab/editor-schema/profiles'
import type { LiveContent } from '../realtime/realtime.ts'

export const contentOf = (
  row: Readonly<{ id: string; content: string | null; body: string }>,
  live: LiveContent,
): DocumentContent => {
  const now = live(row.id)
  if (now !== undefined) return documentContent.parse(now)
  return row.content === null
    ? documentContent.parse(fromMarkdown(row.body, fullProfile))
    : documentContent.parse(JSON.parse(row.content))
}
