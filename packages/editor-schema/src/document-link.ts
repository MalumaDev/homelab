// A link to a document chosen by `@` (FR-F-13): the node holds the document's id only, so it is drawn with its current
// title and icon, and never shows a title to who may not read it (AC-F-13-2). In markdown it is a link to the
// document's address, `[@Title](/documents/<id>)`; the title is written only where the writer gives it (a git
// collection's file), and the address becomes a relative path or the full address there (AC-F-13-3).
import { mergeAttributes, Node } from '@tiptap/core'

const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
const link = new RegExp(`^\\[@([^\\]\\n]*)\\]\\(/documents/(${uuid})\\)`)

const textOf = (value: unknown): string => (typeof value === 'string' ? value : '')

export const documentAddress = (id: string): string => `/documents/${id}`

export const DocumentLink = Node.create({
  name: 'documentLink',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      id: { default: '', rendered: false },
      // The title, only while a file is written; never stored or drawn.
      label: { default: null, rendered: false },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'a[data-type="document-link"]',
        getAttrs: (element) => ({ id: element.getAttribute('data-id') ?? '' }),
      },
    ]
  },

  // Where no title is known (the share link's page, the HTML export): the link alone.
  // ponytail: "@" for its text; the linked document's title drawn there only if a reader asks for it.
  renderHTML({ node, HTMLAttributes }) {
    const id = textOf(node.attrs['id'])
    return [
      'a',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'document-link',
        'data-id': id,
        href: documentAddress(id),
      }),
      '@',
    ]
  },

  markdownTokenName: 'documentLink',

  markdownTokenizer: {
    name: 'documentLink',
    level: 'inline',
    start: (src) => src.indexOf('[@'),
    tokenize: (src) => {
      const found = link.exec(src)
      return found === null
        ? undefined
        : { type: 'documentLink', raw: found[0], id: found[2] ?? '' }
    },
  },

  parseMarkdown: (token, helpers) =>
    helpers.createNode('documentLink', { id: textOf(token['id']) }),

  renderMarkdown: (node) =>
    `[@${textOf(node.attrs?.['label']).replaceAll(/[[\]]/g, '')}](${documentAddress(textOf(node.attrs?.['id']))})`,
})
