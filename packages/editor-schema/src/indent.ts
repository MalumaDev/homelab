// Indent (FR-C-01): a level on paragraphs and headings, in the full profile only. Markdown has no indent, so
// the markdown made from a document keeps the text and leaves the level out (FR-C-02, decision-21).
import { Extension, type CommandProps } from '@tiptap/core'

export const mostIndent = 8

const levelOf = (value: unknown): number => {
  const level = Number(value)
  return Number.isInteger(level) ? Math.min(Math.max(level, 0), mostIndent) : 0
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    indent: {
      // One level more, or one less, on the blocks selected.
      indent: () => ReturnType
      outdent: () => ReturnType
    }
  }
}

const types = ['paragraph', 'heading']

// One level more or less on the paragraphs and headings selected.
const by =
  (step: number) =>
  () =>
  ({ tr, state }: CommandProps) => {
    state.doc.nodesBetween(state.selection.from, state.selection.to, (node, position) => {
      if (!types.includes(node.type.name)) return true
      tr.setNodeAttribute(position, 'indent', levelOf(Number(node.attrs['indent']) + step))
      return false
    })
    return true
  }

export const Indent = Extension.create({
  name: 'indent',

  addGlobalAttributes() {
    return [
      {
        types,
        attributes: {
          indent: {
            default: 0,
            parseHTML: (element) => levelOf(element.getAttribute('data-indent')),
            renderHTML: (attributes) => {
              const level = levelOf(attributes['indent'])
              return level === 0 ? {} : { 'data-indent': level }
            },
          },
        },
      },
    ]
  },

  addCommands() {
    return { indent: by(1), outdent: by(-1) }
  },
})
