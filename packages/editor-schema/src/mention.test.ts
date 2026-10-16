import type { JSONContent } from '@tiptap/core'
import { describe, expect, test } from 'vitest'
import { fromMarkdown, toMarkdown } from './markdown.ts'
import { groupMention, mentionedGroup } from './mention.ts'

const said = (...content: readonly JSONContent[]): JSONContent => ({
  type: 'doc',
  content: [{ type: 'paragraph', content: [...content] }],
})

// A group's mention (FR-E-05, AC-E-05-2): the mention node with the group named in its identifier, in a database
// collection's markdown a link to it, in a git collection's file the text `@` and its name.
describe("a group's mention", () => {
  const platform = {
    type: 'mention',
    attrs: { id: groupMention('Platform team'), label: 'Platform team' },
  }

  test('AC-E-05-2 the mention names the group in the system, and reads back from markdown as the same', () => {
    expect(mentionedGroup(groupMention('Platform team'))).toBe('Platform team')
    expect(mentionedGroup('m-1')).toBeUndefined()
    const written = toMarkdown(said({ type: 'text', text: 'Ask ' }, platform), 'full')
    expect(written).toBe('Ask [@Platform team](mention:group%3APlatform%20team)')
    const read = fromMarkdown(written, 'full').content?.[0]?.content?.[1]
    expect(read).toMatchObject(platform)
  })

  test('AC-E-05-2 in a git file the mention is the text @ and the group’s name', () => {
    const written = toMarkdown(
      said(
        { type: 'text', text: 'Ask ' },
        { ...platform, attrs: { ...platform.attrs, address: null } },
      ),
      'git',
    )
    expect(written).toBe('Ask @Platform team')
  })
})
