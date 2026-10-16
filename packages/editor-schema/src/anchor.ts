// A comment's passage (FR-E-04, decision-26 points 2 and 3): two Yjs relative positions made from the editor's
// selection in the shared document and resolved back on every change; detached when they meet or are gone. The
// start holds to the passage's first character and the end to its last, so words typed against either end stay
// outside it.
import {
  absolutePositionToRelativePosition,
  relativePositionToAbsolutePosition,
} from '@tiptap/y-tiptap'
import * as Y from 'yjs'
import { field } from './state.ts'

// The binding's map from Yjs types to ProseMirror nodes (y-tiptap's `ProsemirrorMapping`).
export type Mapping = Parameters<typeof absolutePositionToRelativePosition>[2]

export type Passage = { readonly start: string; readonly end: string; readonly quote: string }

const toBase64 = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes))
const fromBase64 = (text: string): Uint8Array => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))

// y-tiptap's position, held to the character on the right (assoc 0) or on the left (-1).
const positionAt = (state: Y.Doc, mapping: Mapping, at: number, assoc: number): string => {
  const fragment = state.getXmlFragment(field)
  // Typed `any` by y-tiptap.
  const relative: unknown = absolutePositionToRelativePosition(at, fragment, mapping)
  if (!(relative instanceof Y.RelativePosition)) throw new Error('a position made nothing')
  const found = Y.createAbsolutePositionFromRelativePosition(relative, state)
  if (found === null) throw new Error('a position outside the document')
  return toBase64(
    Y.encodeRelativePosition(Y.createRelativePositionFromTypeIndex(found.type, found.index, assoc)),
  )
}

// The selection from `from` to `to` in the editor's document, with the words on it (at most 500 kept).
export const passageOf = (
  state: Y.Doc,
  mapping: Mapping,
  from: number,
  to: number,
  quote: string,
): Passage => ({
  start: positionAt(state, mapping, from, 0),
  end: positionAt(state, mapping, to, -1),
  quote: quote.slice(0, 500),
})

// Where the passage is now in the editor's document, or null once detached.
export const resolvePassage = (
  state: Y.Doc,
  mapping: Mapping,
  passage: Passage,
): { readonly from: number; readonly to: number } | null => {
  const fragment = state.getXmlFragment(field)
  // y-tiptap reads a text position at the document's first character as misresolved (null, its
  // `isMisresolvedTextPosition`), so a text position is resolved from the start of its text, an element position.
  const at = (position: string): number | null => {
    const relative = Y.decodeRelativePosition(fromBase64(position))
    const found = Y.createAbsolutePositionFromRelativePosition(relative, state)
    if (found === null) return null
    const text = found.type
    const parent = text.parent
    if (!(text instanceof Y.XmlText) || !(parent instanceof Y.XmlElement))
      return relativePositionToAbsolutePosition(state, fragment, relative, mapping)
    const start = relativePositionToAbsolutePosition(
      state,
      fragment,
      Y.createRelativePositionFromTypeIndex(parent, parent.toArray().indexOf(text), 0),
      mapping,
    )
    return start === null ? null : start + found.index
  }
  const from = at(passage.start)
  const to = at(passage.end)
  return from === null || to === null || from >= to ? null : { from, to }
}
