// A mention (FR-C-01), written in markdown as a link to the member, `[@Ann](mention:<id>)`, which every
// markdown reader shows as a link (FR-C-01, git collections), instead of Tiptap's own `[@ id="…"]` form.
import { Mention } from '@tiptap/extension-mention'

const link = /^\[@([^\]\n]+)\]\(mention:([^)\s]+)\)/

const textOf = (value: unknown): string => (typeof value === 'string' ? value : '')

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
