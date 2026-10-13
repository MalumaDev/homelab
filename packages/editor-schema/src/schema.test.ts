import { getSchema, type JSONContent } from '@tiptap/core'
import { describe, expect, test } from 'vitest'
import { fromMarkdown, toMarkdown } from './markdown.ts'
import { extensionsFor } from './profiles.ts'
import { fromYDoc, normalize, toYDoc } from './state.ts'
import { everything, paragraph, text } from './everything.ts'

// What a git collection's documents hold (FR-C-01), as its files write it.
const gitFile = `# Runbook

**bold** *italic* ~~strike~~ [a link](https://example.test/a) [@Ann](mailto:ann@example.test) and a note[^1]

- one
  1. nested

- [x] done
  - [ ] next

| a   | b   |
| --- | --- |
| c   | d   |

\`\`\`ts
const a = 1
\`\`\`

> [!WARNING]
> Mind the gap

[^1]: The note.`

// A document's stored form and the markdown made from it (FR-C-02, decision-21).
describe('the editor schema', () => {
  test('AC-C-02-1 a document using every element is saved and loaded again identical', () => {
    // Every element is in the schema, with nothing dropped on the way in; the schema adds its defaults.
    const stored = normalize(everything, 'full')
    expect(stored).toMatchObject(everything)
    expect(fromYDoc(toYDoc(everything, 'full'), 'full')).toEqual(stored)
  })

  test('AC-C-02-3 markdown made from it holds what markdown writes and keeps the text of the rest', () => {
    const markdown = toMarkdown(everything, 'full')
    for (const written of [
      '# Runbook',
      '**bold**',
      '*italic*',
      '~~strike~~',
      '[a link](https://example.test/a)',
      '[@Ann](mention:u1)',
      'a note[^1]',
      '1. nested',
      '- [x] done',
      '- [ ] next',
      '```ts\nconst a = 1\n```',
      '> [!WARNING]\n> Mind the gap',
      '[^1]: The note.',
    ]) {
      expect(markdown).toContain(written)
    }
    for (const kept of [
      'underline',
      'H2O',
      'red text',
      'marked',
      'centred',
      'indented',
      'merged',
    ]) {
      expect(markdown.replaceAll(/[^\w ]/g, '')).toContain(kept)
    }
  })

  test('AC-C-02-3 a git collection’s file read and written again is identical', () => {
    const read = fromMarkdown(gitFile, 'git')
    expect(toMarkdown(read, 'git')).toBe(gitFile)
    expect(fromMarkdown(toMarkdown(read, 'git'), 'git')).toEqual(read)
  })

  test('code holding a fence, links with brackets or quotes and quoted names come back from markdown', () => {
    const tricky: JSONContent = {
      type: 'doc',
      content: [
        { type: 'codeBlock', attrs: { language: 'md' }, content: [text('```js\nx\n```')] },
        paragraph(
          text('see', [
            { type: 'link', attrs: { href: 'https://example.test/a_(b)', title: 'say "hi"' } },
          ]),
          text(' '),
          // In a git file a mention is its member's address (AC-C-01-2), read back without the identifier.
          {
            type: 'mention',
            attrs: { id: '', label: 'Ann "the" Boss', address: 'ann@example.test' },
          },
        ),
      ],
    }
    const stored = normalize(tricky, 'git')
    expect(fromMarkdown(toMarkdown(stored, 'git'), 'git')).toMatchObject(tricky)
  })

  test('the git profile offers only what plain markdown writes (FR-C-01)', () => {
    const git = getSchema(extensionsFor('git'))
    for (const absent of ['underline', 'textStyle', 'highlight', 'superscript', 'subscript']) {
      expect(git.marks[absent]).toBeUndefined()
    }
    expect(git.nodes['paragraph']?.spec.attrs?.['indent']).toBeUndefined()
    expect(git.nodes['paragraph']?.spec.attrs?.['textAlign']).toBeUndefined()
    expect(git.nodes['tableCell']?.spec.content).toBe('paragraph')
  })
})
