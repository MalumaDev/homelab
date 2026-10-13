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

// In a git collection's file an image or a file is a link to its file in the repository (FR-B-02, AC-B-02-2;
// decision-25: `docs/assets/`), its relative path given before writing and read back as the node's `src`, the
// server turning it into the attachment. A path is relative: no scheme, not from the root.
const relative = (href: string): boolean =>
  !/^[a-z][a-z0-9+.-]*:/i.test(href) && !href.startsWith('/')
const imageLine = /^!\[([^\]\n]*)\]\(([^)\s]+)\)[ \t]*(?:\n|$)/
const fileLine = /^\[([^\]\n]+)\]\(([^)\s]*assets\/[^)\s]+)\)[ \t]*(?:\n|$)/

// Only while a file is written or read; never drawn.
const source = { src: { default: null, rendered: false } }

export const GitImage = AttachedImage.extend({
  markdownTokenName: 'gitImage',
  addAttributes() {
    return { ...this.parent?.(), ...source }
  },
  markdownTokenizer: {
    name: 'gitImage',
    level: 'block',
    start: (src) => src.search(/^!\[/m),
    tokenize: (src) => {
      const found = imageLine.exec(src)
      if (found === null || !relative(found[2] ?? '')) return undefined
      return { type: 'gitImage', raw: found[0], alt: found[1], src: found[2] }
    },
  },
  parseMarkdown: (token, helpers) =>
    helpers.createNode('image', {
      attachmentId: '',
      alt: textOf(token['alt']),
      src: textOf(token['src']),
    }),
  renderMarkdown: (node) =>
    `![${textOf(node.attrs?.['alt']).replaceAll(/[[\]]/g, '')}](${textOf(node.attrs?.['src'])})`,
})

export const GitFile = AttachedFile.extend({
  markdownTokenName: 'gitFile',
  addAttributes() {
    return { ...this.parent?.(), ...source }
  },
  markdownTokenizer: {
    name: 'gitFile',
    level: 'block',
    start: (src) => src.search(/^\[[^\]\n]+\]\([^)\s]*assets\//m),
    tokenize: (src) => {
      const found = fileLine.exec(src)
      if (found === null || !relative(found[2] ?? '')) return undefined
      return { type: 'gitFile', raw: found[0], name: found[1], src: found[2] }
    },
  },
  parseMarkdown: (token, helpers) =>
    helpers.createNode('attachment', {
      attachmentId: '',
      name: textOf(token['name']),
      size: 0,
      src: textOf(token['src']),
    }),
  renderMarkdown: (node) =>
    `[${textOf(node.attrs?.['name']).replaceAll(/[[\]]/g, '')}](${textOf(node.attrs?.['src'])})`,
})
