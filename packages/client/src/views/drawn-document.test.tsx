import { everything } from '@homelab/editor-schema/everything'
import { toHTML, type Drawing } from '@homelab/editor-schema/render'
import { describe, expect, test } from 'vitest'
import { accessibilityViolations, show } from '../test/render.tsx'
import { DrawnDocument } from './drawn-document.tsx'

const drawing: Drawing = {
  image: (id) => `/images/${id}`,
  file: (id) => `/files/${id}`,
  emoji: () => '/emoji/1f680.svg',
  size: (bytes) => `${String(bytes)} B`,
}

const withAttachments = {
  type: 'doc',
  content: [
    ...(everything.content ?? []),
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Launch 🚀',
          marks: [{ type: 'textStyle', attrs: { color: 'var(--hue-red-ink)' } }],
        },
      ],
    },
    { type: 'image', attrs: { attachmentId: 'a-1', alt: 'Sales' } },
    { type: 'attachment', attrs: { attachmentId: 'a-2', name: 'Notes.pdf', size: 2048 } },
  ],
}

// What both drawings must hold, element by element (FR-C-01, FR-B-24, decision-24 point 5).
const elements = [
  'h1',
  'strong',
  'em',
  'u',
  's',
  'sub',
  'sup',
  'mark',
  'a[href="https://example.test/a"]',
  '[data-type="mention"]',
  '[data-type="footnote-reference"]',
  'p[style*="text-align: center"]',
  '[data-indent="2"]',
  'ul > li ol > li',
  'ul[data-type="taskList"] li[data-checked="true"]',
  'th[colspan="2"]',
  'pre code',
  'aside[data-type="callout"][data-kind="warning"]',
  '[data-type="footnote"]',
  'span[style*="color: var(--hue-red-ink)"]',
  'img.emoji[alt="🚀"][src="/emoji/1f680.svg"]',
  'img[src="/images/a-1"][alt="Sales"]',
  'a[href="/files/a-2"][download="Notes.pdf"]',
] as const

describe('the share page’s drawing', () => {
  test('AC-B-24-3 the React drawing holds every element the HTML drawing does, the same', async () => {
    const screen = await show(<DrawnDocument content={withAttachments} drawing={drawing} />)
    const drawn = screen.container
    const html = new DOMParser().parseFromString(toHTML(withAttachments, drawing), 'text/html').body
    for (const selector of elements) {
      const inPage = drawn.querySelectorAll(selector).length
      expect([selector, inPage]).toEqual([selector, html.querySelectorAll(selector).length])
      expect([selector, inPage > 0]).toEqual([selector, true])
    }
    expect(drawn.textContent.replaceAll(/\s+/g, ' ')).toBe(html.textContent.replaceAll(/\s+/g, ' '))
    expect(await accessibilityViolations()).toEqual([])
  })

  test('a colour other than the editor’s is dropped, and nothing written becomes markup', async () => {
    const screen = await show(
      <DrawnDocument
        content={{
          type: 'doc',
          content: [
            {
              type: 'paragraph',
              content: [
                {
                  type: 'text',
                  text: '<b>not bold</b>',
                  marks: [{ type: 'textStyle', attrs: { color: 'red; background: url(x)' } }],
                },
              ],
            },
          ],
        }}
        drawing={drawing}
      />,
    )
    expect(screen.container.querySelector('b')).toBeNull()
    expect(screen.container.querySelector('[style*="url"]')).toBeNull()
    expect(screen.container.textContent).toContain('<b>not bold</b>')
  })
})
