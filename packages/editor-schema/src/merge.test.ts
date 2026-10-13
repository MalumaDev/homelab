import type { JSONContent } from '@tiptap/core'
import { describe, expect, test } from 'vitest'
import * as Y from 'yjs'
import { applyMerged, mergeDocuments, wordChanges } from './merge.ts'
import { fromYDoc, normalize, toYDoc } from './state.ts'

const paragraph = (...content: readonly JSONContent[]): JSONContent => ({
  type: 'paragraph',
  content: [...content],
})
const text = (words: string, ...marks: readonly string[]): JSONContent => ({
  type: 'text',
  text: words,
  ...(marks.length === 0 ? {} : { marks: marks.map((type) => ({ type })) }),
})
const said = (words: string): JSONContent => paragraph(text(words))
const doc = (...content: readonly JSONContent[]): JSONContent =>
  normalize({ type: 'doc', content: [...content] }, 'git')

const base = doc(said('The first step.'), said('Restart the service now.'), said('The end.'))

// The three-way merge of a git document (decision-25 point 10): the last commit, the live document, the file
// brought in.
describe('the merge', () => {
  test('a block changed on one side is taken, whichever side', () => {
    const ours = doc(
      said('The first step, ours.'),
      said('Restart the service now.'),
      said('The end.'),
    )
    const theirs = doc(
      said('The first step.'),
      said('Restart the service now.'),
      said('The end, theirs.'),
    )
    expect(mergeDocuments(base, ours, theirs, 'git')).toEqual({
      document: doc(
        said('The first step, ours.'),
        said('Restart the service now.'),
        said('The end, theirs.'),
      ),
      overlaps: [],
    })
  })

  test('a block changed on both sides merges by its words when they do not overlap', () => {
    const ours = doc(
      said('The first step.'),
      said('Please restart the service now.'),
      said('The end.'),
    )
    const theirs = doc(
      said('The first step.'),
      said('Restart the web service now.'),
      said('The end.'),
    )
    expect(mergeDocuments(base, ours, theirs, 'git')).toEqual({
      document: doc(
        said('The first step.'),
        said('Please restart the web service now.'),
        said('The end.'),
      ),
      overlaps: [],
    })
  })

  test('words changed on both sides are an overlap: the block kept twice, ours then theirs, and recorded', () => {
    const ours = doc(said('The first step.'), said('Restart the service today.'), said('The end.'))
    const theirs = doc(
      said('The first step.'),
      said('Restart the service tomorrow.'),
      said('The end.'),
    )
    const merged = mergeDocuments(base, ours, theirs, 'git')
    expect(merged.document).toEqual(
      doc(
        said('The first step.'),
        said('Restart the service today.'),
        said('Restart the service tomorrow.'),
        said('The end.'),
      ),
    )
    expect(merged.overlaps).toEqual([
      {
        base: [said('Restart the service now.')],
        ours: [said('Restart the service today.')],
        theirs: [said('Restart the service tomorrow.')],
      },
    ])
  })

  test('of two neighbouring blocks changed on both sides, only the one whose words overlap is kept twice', () => {
    const ours = doc(said('The first step.'), said('Restart the service today.'), said('The end.'))
    const theirs = doc(
      said('The first step.'),
      said('Restart the service tomorrow.'),
      said('The end, really.'),
    )
    const merged = mergeDocuments(base, ours, theirs, 'git')
    expect(merged.document).toEqual(
      doc(
        said('The first step.'),
        said('Restart the service today.'),
        said('Restart the service tomorrow.'),
        said('The end, really.'),
      ),
    )
    expect(merged.overlaps).toHaveLength(1)
  })

  test('marks and mentions are kept through a merge by words', () => {
    const mention = {
      type: 'mention',
      attrs: { id: 'm-1', label: 'Ann Example', address: null },
    }
    const start = doc(paragraph(text('Ask '), mention, text(' to restart it now.')))
    const ours = doc(
      paragraph(text('Ask '), mention, text(' to restart it '), text('now', 'bold'), text('.')),
    )
    const theirs = doc(paragraph(text('Please ask '), mention, text(' to restart it now.')))
    expect(mergeDocuments(start, ours, theirs, 'git')).toEqual({
      document: doc(
        paragraph(
          text('Please ask '),
          mention,
          text(' to restart it '),
          text('now', 'bold'),
          text('.'),
        ),
      ),
      overlaps: [],
    })
  })

  test('a block removed on one side is removed; removed on one and changed on the other, the change kept and told', () => {
    const removed = doc(said('The first step.'), said('The end.'))
    expect(mergeDocuments(base, removed, base, 'git').document).toEqual(removed)
    const changed = doc(
      said('The first step.'),
      said('Restart the service later.'),
      said('The end.'),
    )
    const merged = mergeDocuments(base, removed, changed, 'git')
    expect(merged.document).toEqual(changed)
    expect(merged.overlaps).toEqual([
      {
        base: [said('Restart the service now.')],
        ours: [],
        theirs: [said('Restart the service later.')],
      },
    ])
  })

  test('merging a change with itself, or with nothing, changes nothing', () => {
    const cases = [
      doc(said('The first step.'), said('Restart the service now.'), said('The end.')),
      doc(said('A new start.'), said('The first step.'), said('Restart it.'), said('The end.')),
      doc(),
      doc(said('Only this.')),
    ]
    for (const changed of cases) {
      expect(mergeDocuments(base, changed, changed, 'git')).toEqual({
        document: changed,
        overlaps: [],
      })
      expect(mergeDocuments(base, changed, base, 'git')).toEqual({
        document: changed,
        overlaps: [],
      })
      expect(mergeDocuments(base, base, changed, 'git')).toEqual({
        document: changed,
        overlaps: [],
      })
    }
  })

  test('merging a change with itself, or with nothing, changes nothing: 200 changes made at random', () => {
    // A seeded generator, so that a failure comes back the same.
    let seed = 7
    const next = (below: number): number => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648
      return seed % below
    }
    const words = ['restart', 'the', 'service', 'now', 'web', 'please', 'later', 'end']
    for (let round = 0; round < 200; round++) {
      const blocks = [...(base.content ?? [])]
      for (let edit = next(4); edit >= 0; edit--) {
        const at = next(blocks.length + 1)
        const kind = next(3)
        if (kind === 0) blocks.splice(at, 0, said(`${words[next(words.length)] ?? ''} added.`))
        else if (kind === 1 && blocks.length > 0) blocks.splice(at % blocks.length, 1)
        else if (blocks.length > 0)
          blocks.splice(at % blocks.length, 1, said(`Changed ${words[next(words.length)] ?? ''}.`))
      }
      const changed = doc(...blocks)
      expect(mergeDocuments(base, changed, changed, 'git')).toEqual({
        document: changed,
        overlaps: [],
      })
      expect(mergeDocuments(base, changed, base, 'git')).toEqual({
        document: changed,
        overlaps: [],
      })
      expect(mergeDocuments(base, base, changed, 'git')).toEqual({
        document: changed,
        overlaps: [],
      })
    }
  })

  test('the words that changed between two versions of blocks, for the merge editor to show', () => {
    expect(
      wordChanges([said('Restart the service now.')], [said('Restart the web service tomorrow.')]),
    ).toEqual([
      { text: 'Restart the ', change: 'same' },
      { text: 'web ', change: 'added' },
      { text: 'service ', change: 'same' },
      { text: 'now.', change: 'removed' },
      { text: 'tomorrow.', change: 'added' },
    ])
    expect(wordChanges([], [said('New.')])).toEqual([{ text: 'New.', change: 'added' }])
  })

  test('applied to a live document as one Yjs change', () => {
    const live = toYDoc(base, 'git')
    const merged = doc(
      said('The first step.'),
      said('Restart it.'),
      said('The end.'),
      said('Added.'),
    )
    let updates = 0
    live.on('update', () => {
      updates += 1
    })
    applyMerged(live, merged, 'git')
    expect(updates).toBe(1)
    expect(fromYDoc(live, 'git')).toEqual(merged)
    expect(live).toBeInstanceOf(Y.Doc)
  })
})
