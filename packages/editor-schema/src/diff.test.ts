import type { JSONContent } from '@tiptap/core'
import { describe, expect, test } from 'vitest'
import { documentChanges } from './diff.ts'

const said = (words: string): JSONContent => ({
  type: 'paragraph',
  content: [{ type: 'text', text: words }],
})
const doc = (...content: readonly JSONContent[]): JSONContent => ({
  type: 'doc',
  content: [...content],
})

// The difference between two versions of a document (FR-D-04, AC-D-04-1): blocks compared, then the words of a
// block changed; a block added or removed shown whole.
describe('the difference between two versions', () => {
  test('AC-D-04-1 the first and the third of three versions: words added and removed, paragraphs whole', () => {
    const first = doc(
      said('Restart the service now.'),
      said('Freeze merges one hour before.'),
      said('The end.'),
    )
    const third = doc(
      said('Restart the web service now.'),
      said('The end.'),
      said('Tag the release.'),
    )
    expect(documentChanges(first, third)).toEqual([
      {
        change: 'changed',
        words: [
          { text: 'Restart the ', change: 'same' },
          { text: 'web ', change: 'added' },
          { text: 'service now.', change: 'same' },
        ],
      },
      { change: 'removed', words: [{ text: 'Freeze merges one hour before.', change: 'removed' }] },
      { change: 'same', words: [{ text: 'The end.', change: 'same' }] },
      { change: 'added', words: [{ text: 'Tag the release.', change: 'added' }] },
    ])
  })

  test('AC-D-04-1 a version compared with itself shows nothing changed: 100 versions made at random', () => {
    let seed = 11
    const next = (below: number): number => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648
      return seed % below
    }
    const words = ['restart', 'the', 'service', 'now', 'web', 'please', 'later', 'end']
    for (let round = 0; round < 100; round++) {
      const blocks = Array.from({ length: next(6) }, () =>
        said(Array.from({ length: 1 + next(6) }, () => words[next(words.length)] ?? '').join(' ')),
      )
      const version = doc(...blocks)
      expect(documentChanges(version, version).every((block) => block.change === 'same')).toBe(true)
    }
  })
})

const item = (words: string): JSONContent => ({ type: 'listItem', content: [said(words)] })

describe('the difference drawn as the document is', () => {
  test('AC-D-04-1 a list’s items are blocks of their own, a heading keeps its level', () => {
    const before = doc(
      {
        type: 'heading',
        attrs: { level: 2 },
        content: [{ type: 'text', text: 'Before you start' }],
      },
      {
        type: 'bulletList',
        content: [item('Confirm the alert'), item('Tell the on-call channel')],
      },
    )
    const after = doc(
      {
        type: 'heading',
        attrs: { level: 2 },
        content: [{ type: 'text', text: 'Before you start' }],
      },
      {
        type: 'bulletList',
        content: [item('Confirm the alert'), item('Tell the on-call channel now')],
      },
    )
    expect(documentChanges(before, after)).toEqual([
      {
        change: 'same',
        words: [{ text: 'Before you start', change: 'same' }],
        kind: { type: 'heading', level: 2 },
      },
      {
        change: 'same',
        words: [{ text: 'Confirm the alert', change: 'same' }],
        kind: { type: 'item' },
      },
      {
        change: 'changed',
        words: [
          { text: 'Tell the on-call ', change: 'same' },
          { text: 'channel', change: 'removed' },
          { text: 'channel now', change: 'added' },
        ],
        kind: { type: 'item' },
      },
    ])
  })
})
