// Attachments in a document (FR-C-10, decision-22): an image shown, or a file offered for download. A node holds
// the attachment's identifier, never an address: the address is made when the document is drawn, for a member,
// a share link's viewer or an export, so nothing in a document expires or needs rewriting.
import { Node, type JSONContent } from '@tiptap/core'

const textOf = (value: unknown): string => (typeof value === 'string' ? value : '')

// An image: its description is null until it is given, empty when the image is decorative.
export const AttachedImage = Node.create({
  name: 'image',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      attachmentId: { default: '' },
      alt: { default: null },
      title: { default: null },
    }
  },

  parseHTML() {
    return [{ tag: 'img[data-attachment-id]' }]
  },

  renderHTML({ node }) {
    return [
      'img',
      {
        'data-attachment-id': textOf(node.attrs['attachmentId']),
        alt: textOf(node.attrs['alt']),
      },
    ]
  },

  renderMarkdown: (node) =>
    `![${textOf(node.attrs?.['alt']).replaceAll(/[[\]]/g, '')}](attachment:${textOf(node.attrs?.['attachmentId'])})`,
})

// A file offered for download, named as it was uploaded.
export const AttachedFile = Node.create({
  name: 'attachment',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      attachmentId: { default: '' },
      name: { default: '' },
      size: { default: 0 },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-type="attachment"]' }]
  },

  renderHTML({ node }) {
    return [
      'div',
      { 'data-type': 'attachment', 'data-attachment-id': textOf(node.attrs['attachmentId']) },
      textOf(node.attrs['name']),
    ]
  },

  renderMarkdown: (node) =>
    `[${textOf(node.attrs?.['name']).replaceAll(/[[\]]/g, '')}](attachment:${textOf(node.attrs?.['attachmentId'])})`,
})

// Every attachment a document refers to, wherever its nodes are.
export const attachmentsIn = (document: JSONContent): readonly string[] => {
  const found = new Set<string>()
  const walk = (node: JSONContent) => {
    const id: unknown = node.attrs?.['attachmentId']
    if (typeof id === 'string' && id !== '') found.add(id)
    for (const child of node.content ?? []) walk(child)
  }
  walk(document)
  return [...found]
}
