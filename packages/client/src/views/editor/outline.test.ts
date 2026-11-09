import { extensionsFor } from '@homelab/editor-schema/profiles'
import { getSchema } from '@tiptap/core'
import { describe, expect, test } from 'vitest'
import { headingsOf, readingAt } from './outline.ts'

const schema = getSchema(extensionsFor('full'))
const heading = (level: number, text: string) => ({
  type: 'heading',
  attrs: { level },
  content: [{ type: 'text', text }],
})
const paragraph = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] })

describe('the outline', () => {
  test('AC-F-07-1 holds the headings in their order, each with its level and where it starts', () => {
    const doc = schema.nodeFromJSON({
      type: 'doc',
      content: [
        paragraph('Intro'),
        heading(2, 'Before tagging'),
        paragraph('Words'),
        heading(3, 'If something goes wrong'),
        { type: 'heading', attrs: { level: 2 } },
      ],
    })
    const headings = headingsOf(doc)
    expect(headings.map(({ level, text }) => [level, text])).toEqual([
      [2, 'Before tagging'],
      [3, 'If something goes wrong'],
    ])
    expect(headings.map(({ at }) => doc.nodeAt(at)?.textContent)).toEqual([
      'Before tagging',
      'If something goes wrong',
    ])
  })

  test('AC-F-07-2 marks the last heading above the reading line, none before the first', () => {
    expect(readingAt([120, 400, 900], 80)).toBeUndefined()
    expect(readingAt([40, 400, 900], 80)).toBe(0)
    expect(readingAt([-600, -100, 300], 80)).toBe(1)
    expect(readingAt([-900, -600, -100], 80)).toBe(2)
    expect(readingAt([], 80)).toBeUndefined()
  })
})
