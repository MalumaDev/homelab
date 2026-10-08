// A document's stored form (FR-C-02, decision-21): its Yjs state, and the editor's JSON made from it.
import { getSchema, type JSONContent } from '@tiptap/core'
import { prosemirrorJSONToYDoc, yXmlFragmentToProseMirrorRootNode } from '@tiptap/y-tiptap'
import type * as Y from 'yjs'
import { extensionsFor, type Profile } from './profiles.ts'

// The XML fragment Tiptap's collaboration extension edits.
export const field = 'default'

const isContent = (value: unknown): value is JSONContent =>
  typeof value === 'object' && value !== null && typeof Reflect.get(value, 'type') === 'string'

// A document as the editor holds it: checked against the schema, every attribute given its value.
export const normalize = (document: JSONContent, profile: Profile): JSONContent => {
  const json: unknown = getSchema(extensionsFor(profile)).nodeFromJSON(document).toJSON()
  if (!isContent(json)) throw new Error('a document made no JSON')
  return json
}

export const toYDoc = (document: JSONContent, profile: Profile): Y.Doc =>
  prosemirrorJSONToYDoc(getSchema(extensionsFor(profile)), document, field)

export const fromYDoc = (state: Y.Doc, profile: Profile): JSONContent => {
  const json: unknown = yXmlFragmentToProseMirrorRootNode(
    state.getXmlFragment(field),
    getSchema(extensionsFor(profile)),
  ).toJSON()
  if (!isContent(json)) throw new Error('a document made no JSON')
  return json
}
