// A document holding every element of FR-C-01, in the full profile: for the tests of the stored form, the
// markdown made from it, and every way it is drawn (FR-C-02, FR-B-24).
import type { JSONContent } from '@tiptap/core'

type Mark = Readonly<{ type: string; attrs?: Readonly<Record<string, unknown>> }>
export const text = (value: string, marks?: readonly Mark[]): JSONContent =>
  marks === undefined
    ? { type: 'text', text: value }
    : { type: 'text', text: value, marks: marks.map((mark) => ({ ...mark })) }
export const paragraph = (...content: readonly JSONContent[]): JSONContent => ({
  type: 'paragraph',
  content: [...content],
})

// Every element of FR-C-01, in the full profile.
export const everything: JSONContent = {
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
