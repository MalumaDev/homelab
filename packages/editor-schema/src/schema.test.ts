import { getSchema, type JSONContent } from '@tiptap/core'
import { describe, expect, test } from 'vitest'
import { fromMarkdown, toMarkdown } from './markdown.ts'
import { extensionsFor } from './profiles.ts'
import { fromYDoc, normalize, toYDoc } from './state.ts'

type Mark = Readonly<{ type: string; attrs?: Readonly<Record<string, unknown>> }>
const text = (value: string, marks?: readonly Mark[]): JSONContent =>
  marks === undefined
    ? { type: 'text', text: value }
    : { type: 'text', text: value, marks: marks.map((mark) => ({ ...mark })) }
const paragraph = (...content: readonly JSONContent[]): JSONContent => ({
  type: 'paragraph',
  content: [...content],
})

// Every element of FR-C-01, in the full profile.
const everything: JSONContent = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 1 }, content: [text('Runbook')] },
    paragraph(
      text('bold', [{ type: 'bold' }]),
      text(' '),
      text('italic', [{ type: 'italic' }]),
      text(' '),
      text('underline', [{ type: 'underline' }]),
      text(' '),
      text('strike', [{ type: 'strike' }]),
      text(' H'),
      text('2', [{ type: 'subscript' }]),
      text('O e'),
      text('x', [{ type: 'superscript' }]),
      text(' '),
      text('red text', [{ type: 'textStyle', attrs: { color: '#b91c1c' } }]),
      text(' '),
      text('marked', [{ type: 'highlight', attrs: { color: '#fef08a' } }]),
      text(' '),
      text('a link', [{ type: 'link', attrs: { href: 'https://example.test/a' } }]),
      text(' '),
      { type: 'mention', attrs: { id: 'u1', label: 'Ann' } },
      text(' and a note'),
      { type: 'footnoteReference', attrs: { label: '1' } },
    ),
    { type: 'paragraph', attrs: { textAlign: 'center' }, content: [text('centred')] },
    { type: 'paragraph', attrs: { indent: 2 }, content: [text('indented')] },
    {
      type: 'bulletList',
      content: [
        {
          type: 'listItem',
          content: [
            paragraph(text('one')),
            {
              type: 'orderedList',
              attrs: { start: 1 },
              content: [{ type: 'listItem', content: [paragraph(text('nested'))] }],
            },
          ],
        },
      ],
    },
    {
      type: 'taskList',
      content: [
        {
          type: 'taskItem',
          attrs: { checked: true },
          content: [
            paragraph(text('done')),
            {
              type: 'taskList',
              content: [
                { type: 'taskItem', attrs: { checked: false }, content: [paragraph(text('next'))] },
              ],
            },
          ],
        },
      ],
    },
    {
      type: 'table',
      content: [
        {
          type: 'tableRow',
          content: [
            { type: 'tableHeader', attrs: { colspan: 2 }, content: [paragraph(text('merged'))] },
          ],
        },
        {
          type: 'tableRow',
          content: [
            { type: 'tableCell', content: [paragraph(text('a')), paragraph(text('b'))] },
            { type: 'tableCell', content: [paragraph(text('c'))] },
          ],
        },
      ],
    },
    { type: 'codeBlock', attrs: { language: 'ts' }, content: [text('const a = 1')] },
    { type: 'callout', attrs: { kind: 'warning' }, content: [paragraph(text('Mind the gap'))] },
    { type: 'footnote', attrs: { label: '1' }, content: [paragraph(text('The note.'))] },
  ],
}

// What a git collection's documents hold (FR-C-01), as its files write it.
const gitFile = `# Runbook

**bold** *italic* ~~strike~~ [a link](https://example.test/a) [@Ann](mention:u1) and a note[^1]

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
          { type: 'mention', attrs: { id: 'u 2', label: 'Ann "the" Boss' } },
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
