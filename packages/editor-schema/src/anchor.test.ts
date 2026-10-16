import { getSchema, type JSONContent } from '@tiptap/core'
import { initProseMirrorDoc } from '@tiptap/y-tiptap'
import { describe, expect, test } from 'vitest'
import * as Y from 'yjs'
import { passageOf, resolvePassage } from './anchor.ts'
import { extensionsFor } from './profiles.ts'
import { field, toYDoc } from './state.ts'

const schema = getSchema(extensionsFor('full'))
const said = (words: string): JSONContent => ({
  type: 'paragraph',
  content: [{ type: 'text', text: words }],
})
const docOf = (...words: readonly string[]): Y.Doc =>
  toYDoc({ type: 'doc', content: words.map(said) }, 'full')

// The editor's view of the shared document: its ProseMirror document and the mapping the positions need.
const viewOf = (state: Y.Doc) => initProseMirrorDoc(state.getXmlFragment(field), schema)

// The passage's words as the editor would draw them, or null when detached.
const wordsOn = (state: Y.Doc, passage: ReturnType<typeof passageOf>): string | null => {
  const { doc, mapping } = viewOf(state)
  const range = resolvePassage(state, mapping, passage)
  return range === null ? null : doc.textBetween(range.from, range.to)
}

// A passage made on the words of the paragraph at `index`, from `start` for `length` characters.
const passageOn = (state: Y.Doc, index: number, start: number, length: number) => {
  const { doc, mapping } = viewOf(state)
  let from = 0
  doc.forEach((node, offset, i) => {
    if (i === index) from = offset + 1 + start
  })
  return passageOf(state, mapping, from, from + length, doc.textBetween(from, from + length))
}

const textOf = (state: Y.Doc, index: number): Y.XmlText => {
  const paragraph = state.getXmlFragment(field).get(index)
  if (!(paragraph instanceof Y.XmlElement)) throw new Error('no paragraph')
  const text = paragraph.get(0)
  if (!(text instanceof Y.XmlText)) throw new Error('no text')
  return text
}

// A comment's passage as two Yjs relative positions (FR-E-04, decision-26 points 2 and 3).
describe("a comment's passage", () => {
  test('AC-E-04-1 words added before the passage, it stays on its words; the passage deleted, it is detached with its words', () => {
    const state = docOf('Restart the service now.', 'The end.')
    const passage = passageOn(state, 0, 12, 7)
    expect(passage.quote).toBe('service')
    expect(wordsOn(state, passage)).toBe('service')

    textOf(state, 0).insert(0, 'Please ')
    textOf(state, 0).insert(19, 'web ')
    expect(wordsOn(state, passage)).toBe('service')

    textOf(state, 0).delete(23, 7)
    expect(wordsOn(state, passage)).toBeNull()
    expect(passage.quote).toBe('service')
  })

  test('words typed right against either end stay outside it', () => {
    const state = docOf('Restart the service now.')
    const passage = passageOn(state, 0, 0, 7)
    expect(wordsOn(state, passage)).toBe('Restart')
    textOf(state, 0).insert(0, 'Now: ')
    textOf(state, 0).insert(12, '!')
    expect(wordsOn(state, passage)).toBe('Restart')
  })

  test('part of it deleted, it is what is left; its paragraph removed, it is detached', () => {
    const state = docOf('Restart the service now.', 'The end.')
    const passage = passageOn(state, 0, 0, 11)
    textOf(state, 0).delete(0, 8)
    expect(wordsOn(state, passage)).toBe('the')
    state.getXmlFragment(field).delete(0, 1)
    expect(wordsOn(state, passage)).toBeNull()
  })

  test('a passage inside a quote follows its words', () => {
    const state = toYDoc(
      {
        type: 'doc',
        content: [
          said('Before.'),
          { type: 'blockquote', content: [said('Restart the service now.')] },
        ],
      },
      'full',
    )
    const { doc, mapping } = viewOf(state)
    const from = doc.child(0).nodeSize + 2 + 12
    const passage = passageOf(state, mapping, from, from + 7, 'service')
    expect(wordsOn(state, passage)).toBe('service')
    const quote = state.getXmlFragment(field).get(1)
    if (!(quote instanceof Y.XmlElement)) throw new Error('no quote')
    const paragraph = quote.get(0)
    if (!(paragraph instanceof Y.XmlElement)) throw new Error('no paragraph')
    const words = paragraph.get(0)
    if (!(words instanceof Y.XmlText)) throw new Error('no text')
    words.insert(0, 'Please ')
    expect(wordsOn(state, passage)).toBe('service')
  })

  test('the positions are carried as base64 and read on another copy of the document', () => {
    const state = docOf('Restart the service now.')
    const passage = passageOn(state, 0, 12, 7)
    const copy = new Y.Doc()
    Y.applyUpdate(copy, Y.encodeStateAsUpdate(state))
    expect(passage.start).toMatch(/^[A-Za-z0-9+/]+=*$/)
    expect(wordsOn(copy, passage)).toBe('service')
  })

  // Property-style (S5 plan step 4): random edits outside a passage never move it onto other words.
  test('random edits around a passage never move it onto other words', () => {
    let seed = 7
    const random = (below: number): number => {
      seed = (seed * 1103515245 + 12345) % 2 ** 31
      return seed % below
    }
    for (let run = 0; run < 200; run += 1) {
      const state = docOf('Freeze merges one hour before the release.', 'Restart the service now.')
      const passage = passageOn(state, 0, 14, 8)
      let at = 14
      for (let edit = 0; edit < 20; edit += 1) {
        const text = textOf(state, 0)
        const before = random(2) === 0
        if (random(3) === 0) {
          const span = before ? at : text.length - at - 8
          if (span === 0) continue
          const length = 1 + random(Math.min(span, 5))
          const from = before ? random(at - length + 1) : at + 8 + random(span - length + 1)
          text.delete(from, length)
          if (before) at -= length
        } else {
          const from = before ? random(at + 1) : at + 8 + random(text.length - at - 8 + 1)
          text.insert(from, 'xy')
          if (before) at += 2
        }
      }
      expect(wordsOn(state, passage)).toBe('one hour')
    }
  })
})
