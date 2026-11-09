import { extensionsFor } from '@homelab/editor-schema/profiles'
import { getSchema } from '@tiptap/core'
import { EditorState } from '@tiptap/pm/state'
import { describe, expect, test } from 'vitest'
import { matchesIn, replacing } from './find.ts'

const schema = getSchema(extensionsFor('full'))
const paragraph = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const stateOf = (...lines: readonly string[]) =>
  EditorState.create({
    schema,
    doc: schema.nodeFromJSON({ type: 'doc', content: lines.map(paragraph) }),
  })

describe('find and replace', () => {
  test('AC-F-09-1 finds a word wherever it is, whatever its case, in order', () => {
    const state = stateOf('Tag the release.', 'RELEASE notes', 'After the release, rest.')
    const found = matchesIn(state.doc, 'release')
    expect(found.map(({ from, to }) => state.doc.textBetween(from, to))).toEqual([
      'release',
      'RELEASE',
      'release',
    ])
    expect(matchesIn(state.doc, '')).toEqual([])
    expect(matchesIn(state.doc, 'a.b')).toEqual([])
  })

  test('AC-F-09-1 replaces the three as one change, or only the one chosen', () => {
    const state = stateOf('Tag the release.', 'RELEASE notes', 'After the release, rest.')
    const found = matchesIn(state.doc, 'release')
    const all = state.apply(replacing(state, found, 'launch'))
    expect(all.doc.textBetween(0, all.doc.content.size, '\n')).toBe(
      'Tag the launch.\nlaunch notes\nAfter the launch, rest.',
    )
    const one = state.apply(replacing(state, found.slice(1, 2), 'Launch'))
    expect(one.doc.textBetween(0, one.doc.content.size, '\n')).toBe(
      'Tag the release.\nLaunch notes\nAfter the release, rest.',
    )
  })
})
