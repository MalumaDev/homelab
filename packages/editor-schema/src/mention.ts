// A mention (FR-C-01), written in markdown as a link to the member, `[@Ann](mention:<id>)`, which every
// markdown reader shows as a link (FR-C-01, git collections), instead of Tiptap's own `[@ id="…"]` form.
import { Mention } from '@tiptap/extension-mention'

const link = /^\[@([^\]\n]+)\]\(mention:([^)\s]+)\)/

const textOf = (value: unknown): string => (typeof value === 'string' ? value : '')

// A group's mention is the same node, the group named in its identifier (FR-E-05, AC-E-05-2): groups are known by
// name from sign-in, and have no identifier of their own.
const groupPrefix = 'group:'
export const groupMention = (name: string): string => `${groupPrefix}${name}`
export const mentionedGroup = (id: string): string | undefined =>
  id.startsWith(groupPrefix) ? id.slice(groupPrefix.length) : undefined

export const MentionLink = Mention.extend({
  markdownTokenName: 'mentionLink',

  markdownTokenizer: {
    name: 'mentionLink',
    level: 'inline',
    start: (src) => src.indexOf('[@'),
    tokenize: (src) => {
      const found = link.exec(src)
      return found === null
        ? undefined
        : {
            type: 'mentionLink',
            raw: found[0],
            label: found[1],
            id: decodeURIComponent(found[2] ?? ''),
          }
    },
  },

  parseMarkdown: (token, helpers) =>
    helpers.createNode('mention', { id: textOf(token['id']), label: textOf(token['label']) }),

  renderMarkdown: (node) =>
    `[@${textOf(node.attrs?.['label']).replaceAll(/[[\]]/g, '')}](mention:${encodeURIComponent(textOf(node.attrs?.['id']))})`,
})

// In a git collection's file, a mention is a link to the member's e-mail address, `[@Ann](mailto:ann@…)`, and a
// member without one is the text `@Ann`: no identifier of the system is written (FR-C-01, AC-C-01-2). The
// address is given before writing and read back as the node's `address`, the server turning it into the member.
const mail = /^\[@([^\]\n]+)\]\(mailto:([^)\s]+)\)/

export const GitMention = MentionLink.extend({
  markdownTokenName: 'mentionMail',

  addAttributes() {
    return {
      ...this.parent?.(),
      // Only while a file is written or read; never drawn.
      address: { default: null, rendered: false },
    }
  },

  markdownTokenizer: {
    name: 'mentionMail',
    level: 'inline',
    start: (src) => src.indexOf('[@'),
    tokenize: (src) => {
      const found = mail.exec(src)
      return found === null
        ? undefined
        : { type: 'mentionMail', raw: found[0], label: found[1], address: found[2] }
    },
  },

  parseMarkdown: (token, helpers) =>
    helpers.createNode('mention', {
      id: '',
      label: textOf(token['label']),
      address: textOf(token['address']),
    }),

  renderMarkdown: (node) => {
    const label = textOf(node.attrs?.['label']).replaceAll(/[[\]]/g, '')
    const address = textOf(node.attrs?.['address'])
    return address === '' ? `@${label}` : `[@${label}](mailto:${address})`
  },
})
