// A document's JSON as the editor stored it, or, for one never opened in the editor since it was written
// (S1 and S2 documents, imports), made from its markdown as the editor would load it (decision-21 point 2).
import { documentContent, type DocumentContent } from '@homelab/contract/document-content'
import { fromMarkdown } from '@homelab/editor-schema/markdown'
import { fullProfile } from '@homelab/editor-schema/profiles'

export const contentOf = (
  row: Readonly<{ content: string | null; body: string }>,
): DocumentContent =>
  row.content === null
    ? documentContent.parse(fromMarkdown(row.body, fullProfile))
    : documentContent.parse(JSON.parse(row.content))
