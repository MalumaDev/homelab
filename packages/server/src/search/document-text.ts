// The words a reader reads in a document (FR-F-01, AC-F-01-3): its text, a mention by the name shown; never a
// mark, a link's address or an identifier, which live in attributes.
import type { JSONContent } from '@tiptap/core'

const pieces = (node: JSONContent): string[] => {
  if (node.type === 'text') return [node.text ?? '']
  if (node.type === 'mention') return [String(node.attrs?.['label'] ?? '')]
  if (node.type === 'hardBreak') return ['\n']
  // A node holding others is a block, apart from the next one; inline pieces join as written.
  return node.content === undefined ? [] : [...node.content.flatMap(pieces), '\n']
}

export const documentText = (doc: JSONContent): string =>
  pieces(doc)
    .join('')
    .split(/\s+/)
    .filter((word) => word !== '')
    .join(' ')
