// A callout (FR-C-01): a block of a kind (note, tip, important, warning, caution), written in markdown as
// GitHub's alerts, which GitHub, GitLab and Obsidian render, so a git collection's files read well outside
// the system (decision-21).
import { Node } from '@tiptap/core'

export const calloutKinds = ['note', 'tip', 'important', 'warning', 'caution'] as const
export type CalloutKind = (typeof calloutKinds)[number]

const kindOf = (value: unknown): CalloutKind =>
  calloutKinds.find((kind) => kind === String(value).toLowerCase()) ?? 'note'

const alert = /^> \[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*\n((?:>.*(?:\n|$))*)/i

export const Callout = Node.create({
  name: 'callout',
  group: 'block',
  content: 'block+',
  defining: true,

  addAttributes() {
    return {
      kind: {
        default: 'note',
        parseHTML: (element) => kindOf(element.getAttribute('data-kind')),
        renderHTML: (attributes) => ({ 'data-kind': kindOf(attributes['kind']) }),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'aside[data-type="callout"]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['aside', { ...HTMLAttributes, 'data-type': 'callout' }, 0]
  },

  markdownTokenizer: {
    name: 'callout',
    level: 'block',
    start: (src) => src.search(/^> \[!/m),
    tokenize: (src, _tokens, lexer) => {
      const found = alert.exec(src)
      if (found === null) return undefined
      // The quote's lines without their marker.
      const inner = (found[2] ?? '').replaceAll(/^> ?/gm, '').replace(/\n$/, '')
      return {
        type: 'callout',
        raw: found[0],
        kind: kindOf(found[1]),
        tokens: lexer.blockTokens(inner),
      }
    },
  },

  parseMarkdown: (token, helpers) =>
    helpers.createNode(
      'callout',
      { kind: kindOf(token['kind']) },
      helpers.parseChildren(token.tokens ?? []),
    ),

  renderMarkdown: (node, helpers) => {
    const inner = helpers.renderChildren(node.content ?? [], '\n\n')
    const quoted = inner
      .split('\n')
      .map((line) => (line === '' ? '>' : `> ${line}`))
      .join('\n')
    return `> [!${kindOf(node.attrs?.['kind']).toUpperCase()}]\n${quoted}`
  },
})
