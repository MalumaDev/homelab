import type { JSONContent } from '@tiptap/core'
import { describe, expect, test } from 'vitest'
import { fromMarkdown, toMarkdown } from './markdown.ts'

const setup = '0b6f3c9e-1d2a-4c5b-8e7f-9a0b1c2d3e4f'

const said = (...content: readonly JSONContent[]): JSONContent => ({
  type: 'doc',
  content: [{ type: 'paragraph', content: [...content] }],
})

// A link to a document (FR-F-13): a node holding its id, its title never stored; in markdown a link to its address,
// the title written only where it is given while a file is made.
describe('a link to a document', () => {
  test('AC-F-13-3 in a database collection it is the address, read back as the same link', () => {
    const written = toMarkdown(
      said({ type: 'text', text: 'See ' }, { type: 'documentLink', attrs: { id: setup } }),
      'full',
    )
    expect(written).toBe(`See [@](/documents/${setup})`)
    expect(fromMarkdown(written, 'full').content?.[0]?.content?.[1]).toEqual({
      type: 'documentLink',
      attrs: { id: setup, label: null },
    })
  })

  test('AC-F-13-3 in a file its title is written when given, and read back as the same link', () => {
    const written = toMarkdown(
      said({ type: 'documentLink', attrs: { id: setup, label: 'Set [up]' } }),
      'git',
    )
    expect(written).toBe(`[@Set up](/documents/${setup})`)
    expect(fromMarkdown(written, 'git').content?.[0]?.content?.[0]).toEqual({
      type: 'documentLink',
      attrs: { id: setup, label: null },
    })
  })

  test('a link to anything else stays a link', () => {
    const read = fromMarkdown('[@Ann](https://example.test/documents/x)', 'full')
    expect(read.content?.[0]?.content?.[0]?.type).toBe('text')
  })
})
