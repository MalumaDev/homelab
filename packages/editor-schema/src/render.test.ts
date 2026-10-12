import type { JSONContent } from '@tiptap/core'
import { describe, expect, test } from 'vitest'
import { everything, paragraph, text } from './everything.ts'
import { toHTML, type Drawing } from './render.ts'

const drawing: Drawing = {
  image: (id) => `/images/${id}`,
  file: (id) => `/files/${id}`,
  emoji: (emoji) => `/emoji/${String(emoji.codePointAt(0)?.toString(16))}.svg`,
  size: (bytes) => `${String(bytes)} B`,
}

const doc = (...content: readonly JSONContent[]): JSONContent => ({
  type: 'doc',
  content: [...content],
})

// The document drawn from its JSON, without a DOM (FR-B-24, decision-24).
describe('the document drawn as HTML', () => {
  test('AC-B-24-1 every element of FR-C-01 is drawn, merged cells, alignment and indent included', () => {
    const html = toHTML(everything, drawing)
    for (const drawn of [
      /<h1>Runbook<\/h1>/,
      /<strong>bold<\/strong>/,
      /<em>italic<\/em>/,
      /<u>underline<\/u>/,
      /<s>strike<\/s>/,
      /<sub>2<\/sub>/,
      /<sup>x<\/sup>/,
      /<mark>marked<\/mark>/,
      /<a [^>]*href="https:\/\/example\.test\/a"[^>]*>a link<\/a>/,
      /data-type="mention"[^>]*>@?Ann/,
      /data-type="footnote-reference"/,
      /<p style="text-align: center;?">centred<\/p>/,
      /data-indent="2"[^>]*>indented/,
      /<ul><li><p>one<\/p><ol[^>]*><li><p>nested<\/p><\/li><\/ol><\/li><\/ul>/,
      /data-type="taskList"/,
      /data-checked="true"/,
      /<th colspan="2"[^>]*><p>merged<\/p><\/th>/,
      /<pre><code class="language-ts">const a = 1<\/code><\/pre>/,
      /<aside(?=[^>]*data-type="callout")(?=[^>]*data-kind="warning")[^>]*><p>Mind the gap<\/p><\/aside>/,
      /data-type="footnote"/,
    ]) {
      expect(html).toMatch(drawn)
    }
  })

  test('an image is drawn from the address given; a file as its name, a download, and its size', () => {
    const html = toHTML(
      doc(
        { type: 'image', attrs: { attachmentId: 'a-1', alt: 'Sales' } },
        { type: 'attachment', attrs: { attachmentId: 'a-2', name: 'Notes.pdf', size: 2048 } },
      ),
      drawing,
    )
    expect(html).toContain('<img src="/images/a-1" alt="Sales"')
    expect(html).toMatch(/<a href="\/files\/a-2" download="Notes.pdf">Notes.pdf<\/a>/)
    expect(html).toContain('2048 B')
    const offline = toHTML(
      doc({ type: 'attachment', attrs: { attachmentId: 'a-2', name: 'Notes.pdf', size: 2048 } }),
      { ...drawing, file: () => undefined },
    )
    expect(offline).not.toContain('<a ')
    expect(offline).toContain('Notes.pdf')
  })

  test('AC-C-15-1 an emoji is a Twemoji image whose text is the character', () => {
    expect(toHTML(doc(paragraph(text('Launch 🚀 <now>'))), drawing)).toContain(
      'Launch <img class="emoji" src="/emoji/1f680.svg" alt="🚀" draggable="false"> &lt;now&gt;',
    )
  })

  test('only the editor’s colours are drawn; any other colour is dropped', () => {
    const html = toHTML(
      doc(
        paragraph(
          text('kept', [{ type: 'textStyle', attrs: { color: 'var(--hue-red-ink)' } }]),
          text('dropped', [{ type: 'textStyle', attrs: { color: 'red; background: url(x)' } }]),
          text('plain', [{ type: 'highlight', attrs: { color: 'url(x)' } }]),
        ),
      ),
      drawing,
    )
    expect(html).toContain('<span style="color: var(--hue-red-ink)">kept</span>')
    expect(html).not.toContain('url(x)')
    expect(html).toContain('dropped')
    expect(html).toContain('<mark>plain</mark>')
  })

  test('what a member wrote is never markup: text and attributes escaped, unsafe links emptied', () => {
    const html = toHTML(
      doc(
        paragraph(
          text('<script>alert(1)</script>'),
          text('x', [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }]),
        ),
        { type: 'image', attrs: { attachmentId: '" onerror="alert(1)', alt: '"><script>' } },
      ),
      drawing,
    )
    expect(html).not.toMatch(/<script/i)
    expect(html).not.toContain('javascript:')
    // An attribute's quote stays inside its value: no new attribute is made.
    expect(html).not.toMatch(/ onerror="/)
  })
})
