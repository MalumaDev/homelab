// An overlap resolved in the text (FR-C-06; decision-25 point 11): the member's version and the one brought in
// stand one after the other; the choice replaces them with one, the other or both, as one change of the editor,
// so everyone sees it and undo takes it back. Found by their content, wherever typing has moved them.
import type { Editor, JSONContent } from '@tiptap/core'
import { Fragment, type Node } from '@tiptap/pm/model'

// What a member may do with an overlap: keep their version, the one brought in, both, or edit it in the text.
export const overlapChoices = ['ours', 'theirs', 'both', 'by-hand'] as const
export type OverlapChoice = (typeof overlapChoices)[number]

// Where the two versions stand, as positions in the document; nothing when they are no longer there as they
// were.
const placeOf = (
  editor: Editor,
  ours: readonly Node[],
  theirs: readonly Node[],
): { readonly from: number; readonly to: number } | undefined => {
  const wanted = [...ours, ...theirs]
  const blocks: { node: Node; at: number }[] = []
  editor.state.doc.forEach((node, at) => {
    blocks.push({ node, at })
  })
  for (let start = 0; start + wanted.length <= blocks.length; start++) {
    if (wanted.every((node, at) => blocks[start + at]?.node.eq(node) === true)) {
      const last = blocks[start + wanted.length - 1]
      const first = blocks[start]
      if (first === undefined || last === undefined) return undefined
      return { from: first.at, to: last.at + last.node.nodeSize }
    }
  }
  return undefined
}

// The choice applied; false when the versions were changed since and the member edits them in the text.
export const resolveOverlap = (
  editor: Editor,
  ours: readonly JSONContent[],
  theirs: readonly JSONContent[],
  choice: OverlapChoice,
): boolean => {
  const nodes = (blocks: readonly JSONContent[]) =>
    blocks.map((block) => editor.schema.nodeFromJSON(block))
  const [mine, yours] = [nodes(ours), nodes(theirs)]
  const place = placeOf(editor, mine, yours)
  if (place === undefined) return false
  if (choice === 'both') return true
  if (choice === 'by-hand') {
    editor
      .chain()
      .focus()
      .setTextSelection(place.from + 1)
      .run()
    return true
  }
  const kept = choice === 'ours' ? mine : yours
  editor.view.dispatch(editor.state.tr.replaceWith(place.from, place.to, Fragment.from(kept)))
  return true
}
