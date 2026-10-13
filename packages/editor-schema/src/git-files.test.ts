import type { JSONContent } from '@tiptap/core'
import { describe, expect, test } from 'vitest'
import { fromMarkdown, toMarkdown } from './markdown.ts'

const doc = (...content: readonly JSONContent[]): JSONContent => ({
  type: 'doc',
  content: [...content],
})

// What a git collection's file holds for a mention and an attachment (FR-C-01, AC-C-01-2, AC-B-02-2; decision-25):
// links a markdown reader follows, no identifier of the system.
describe('mentions and attachments in a git file', () => {
  test('AC-C-01-2 a mention is a link to the member’s address, and reads back as a mention of it', () => {
    const written = toMarkdown(
      doc({
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Ask ' },
          {
            type: 'mention',
            attrs: { id: 'm-1', label: 'Ann Example', address: 'ann@example.test' },
          },
          { type: 'text', text: ' or ' },
          { type: 'mention', attrs: { id: 'm-2', label: 'Bo', address: null } },
        ],
      }),
      'git',
    )
    expect(written).toBe('Ask [@Ann Example](mailto:ann@example.test) or @Bo')
    expect(written).not.toContain('m-1')
    const read = fromMarkdown(written, 'git')
    expect(read.content?.[0]?.content?.[1]).toMatchObject({
      type: 'mention',
      attrs: { label: 'Ann Example', address: 'ann@example.test' },
    })
    expect(read.content?.[0]?.content?.[2]).toMatchObject({ type: 'text', text: ' or @Bo' })
  })

  test('AC-B-02-2 an image and a file are links to their files in the repository, read back as such', () => {
    const written = toMarkdown(
      doc(
        { type: 'image', attrs: { attachmentId: 'a-1', alt: 'Chart', src: 'assets/chart.png' } },
        {
          type: 'attachment',
          attrs: { attachmentId: 'a-2', name: 'Notes.pdf', size: 2048, src: '../assets/Notes.pdf' },
        },
      ),
      'git',
    )
    expect(written).toBe('![Chart](assets/chart.png)\n\n[Notes.pdf](../assets/Notes.pdf)')
    expect(written).not.toContain('a-1')
    const read = fromMarkdown(written, 'git')
    expect(read.content?.[0]).toMatchObject({
      type: 'image',
      attrs: { alt: 'Chart', src: 'assets/chart.png' },
    })
    expect(read.content?.[1]).toMatchObject({
      type: 'attachment',
      attrs: { name: 'Notes.pdf', src: '../assets/Notes.pdf' },
    })
  })

  test('a link to elsewhere stays a link, not an attachment', () => {
    const read = fromMarkdown('[the guide](https://example.test/guide.pdf)', 'git')
    expect(read.content?.[0]?.content?.[0]).toMatchObject({
      type: 'text',
      marks: [{ type: 'link', attrs: { href: 'https://example.test/guide.pdf' } }],
    })
  })
})
