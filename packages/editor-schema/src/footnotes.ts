// Footnotes (FR-C-01): a reference in the text and its note, written in markdown as GitHub does
// (`[^1]` and `[^1]: …`) (decision-21). A note is a block of its own, shown with the others at the end.
import { Node } from '@tiptap/core'

const reference = /^\[\^([^\]\s]+)\](?!:)/
const definition = /^\[\^([^\]\s]+)\]:[ \t]*([^\n]*)(?:\n|$)/

const labelOf = (value: unknown): string => (typeof value === 'string' ? value : '')

export const FootnoteReference = Node.create({
  name: 'footnoteReference',
  group: 'inline',
  inline: true,
  atom: true,

  addAttributes() {
    return {
      label: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-label') ?? '',
        renderHTML: (attributes) => ({ 'data-label': labelOf(attributes['label']) }),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'sup[data-type="footnote-reference"]' }]
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      'sup',
      { ...HTMLAttributes, 'data-type': 'footnote-reference' },
      labelOf(node.attrs['label']),
    ]
  },

  markdownTokenizer: {
    name: 'footnoteReference',
    level: 'inline',
    start: (src) => src.indexOf('[^'),
    tokenize: (src) => {
      const found = reference.exec(src)
      return found === null
        ? undefined
        : { type: 'footnoteReference', raw: found[0], label: found[1] }
    },
  },

  parseMarkdown: (token, helpers) =>
    helpers.createNode('footnoteReference', { label: labelOf(token['label']) }),

  renderMarkdown: (node) => `[^${labelOf(node.attrs?.['label'])}]`,
})

export const Footnote = Node.create({
  name: 'footnote',
  group: 'block',
  content: 'paragraph',

  addAttributes() {
    return {
      label: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-label') ?? '',
        renderHTML: (attributes) => ({ 'data-label': labelOf(attributes['label']) }),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-type="footnote"]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', { ...HTMLAttributes, 'data-type': 'footnote' }, 0]
  },

  markdownTokenizer: {
    name: 'footnote',
    level: 'block',
    start: (src) => src.search(/^\[\^[^\]\s]+\]:/m),
    tokenize: (src, _tokens, lexer) => {
      const found = definition.exec(src)
      return found === null
        ? undefined
        : {
            type: 'footnote',
            raw: found[0],
            label: found[1],
            tokens: lexer.inlineTokens(found[2] ?? ''),
          }
    },
  },

  parseMarkdown: (token, helpers) =>
    helpers.createNode('footnote', { label: labelOf(token['label']) }, [
      helpers.createNode('paragraph', undefined, helpers.parseInline(token.tokens ?? [])),
    ]),

  renderMarkdown: (node, helpers) =>
    `[^${labelOf(node.attrs?.['label'])}]: ${helpers.renderChildren(node.content ?? [])}`,
})
