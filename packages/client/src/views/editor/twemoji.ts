// Emoji in the editor drawn by Twemoji (FR-C-15, decision-20 point 7, decision-21): decorations only, so the
// document keeps the character, copied and read aloud as itself.
import { Extension } from '@tiptap/core'
import type { Node as ProseMirrorNode } from '@tiptap/pm/model'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { emojiFile, emojiPattern } from '@homelab/editor-schema/emoji'

const key = new PluginKey<DecorationSet>('twemoji')

const decorate = (doc: ProseMirrorNode): DecorationSet => {
  const found: Decoration[] = []
  doc.descendants((node, position) => {
    if (!node.isText) return
    for (const match of (node.text ?? '').matchAll(emojiPattern)) {
      const from = position + match.index
      found.push(
        Decoration.inline(from, from + match[0].length, {
          class: 'emoji',
          'data-emoji': match[0],
          style: `background-image: url("${emojiFile(match[0])}")`,
        }),
      )
    }
  })
  return DecorationSet.create(doc, found)
}

export const Twemoji = Extension.create({
  name: 'twemoji',

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key,
        state: {
          init: (_config, state) => decorate(state.doc),
          apply: (transaction, set) => (transaction.docChanged ? decorate(transaction.doc) : set),
        },
        props: {
          decorations: (state) => key.getState(state),
        },
      }),
    ]
  },
})
