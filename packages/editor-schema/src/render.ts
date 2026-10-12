// A document drawn from its JSON, without a DOM or an editor (FR-B-24, decision-24): each element by the same
// `renderHTML` the editor uses, through @tiptap/static-renderer, except what depends on where it is drawn.
// An image's and a file's address are given by the caller (a member's, a share link's, a `data:` address in an
// export); emoji are Twemoji images, as the editor's decoration draws them (FR-C-15); a colour is drawn only if
// it is one the editor offers. The same rules serve the share page's React drawing (`drawingRules`).
import type { JSONContent } from '@tiptap/core'
import {
  renderToHTMLString,
  serializeAttrsToHTMLString,
  serializeChildrenToHTMLString,
} from '@tiptap/static-renderer/pm/html-string'
import { emojiRuns } from './emoji.ts'
import { extensionsFor, fullProfile } from './profiles.ts'

export interface Drawing {
  // Where an image is read, by its attachment.
  readonly image: (id: string) => string
  // Where a file is downloaded, or nothing where it cannot be (an exported file).
  readonly file: (id: string) => string | undefined
  // Where Twemoji's drawing of an emoji is.
  readonly emoji: (emoji: string) => string
  // A file's size, in the reader's words.
  readonly size: (bytes: number) => string
}

const textOf = (value: unknown): string => (typeof value === 'string' ? value : '')

// The colours the editor offers (blocks.ts in the client): their hue's ink, which keeps its contrast in both
// themes. Anything else in a stored document is dropped, so no member-written CSS reaches a page.
const palette = /^var\(--hue-(?:red|orange|green|blue|purple)-ink\)$/
export const allowedColour = (value: unknown): string | undefined =>
  typeof value === 'string' && palette.test(value) ? value : undefined

const escape = (value: string): string =>
  value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

// The parts of an attached file: its name, a link to it where there is one, and its size.
export const fileParts = (attrs: Readonly<Record<string, unknown>>, drawing: Drawing) => {
  const id = textOf(attrs['attachmentId'])
  const size = attrs['size']
  return {
    name: textOf(attrs['name']),
    href: drawing.file(id),
    size: drawing.size(typeof size === 'number' ? size : 0),
  }
}

export const toHTML = (document: JSONContent, drawing: Drawing): string =>
  renderToHTMLString({
    // Every document is drawn with the full profile: the git one is a part of it (FR-C-01).
    extensions: extensionsFor(fullProfile),
    content: document,
    options: {
      nodeMapping: {
        text: ({ node }) =>
          emojiRuns(node.text ?? '')
            .map((run) =>
              run.emoji
                ? `<img class="emoji"${serializeAttrsToHTMLString({ src: drawing.emoji(run.text), alt: run.text, draggable: 'false' })}>`
                : escape(run.text),
            )
            .join(''),
        image: ({ node }) =>
          `<img${serializeAttrsToHTMLString({
            src: drawing.image(textOf(node.attrs['attachmentId'])),
            alt: textOf(node.attrs['alt']),
            class: 'attached-image',
          })}>`,
        // A task's box, read-only, named by the task's own words (the editor's names it the same way).
        taskItem: ({ node, children }) =>
          `<li${serializeAttrsToHTMLString({ 'data-type': 'taskItem', 'data-checked': String(node.attrs['checked'] === true) })}><label><input${serializeAttrsToHTMLString({ type: 'checkbox', 'aria-label': node.textContent, disabled: '', ...(node.attrs['checked'] === true ? { checked: '' } : {}) })}><span></span></label><div>${serializeChildrenToHTMLString(children)}</div></li>`,
        attachment: ({ node }) => {
          const { name, href, size } = fileParts(node.attrs, drawing)
          const label = escape(name)
          return `<div class="attached-file" data-type="attachment">${
            href === undefined
              ? `<span>${label}</span>`
              : `<a${serializeAttrsToHTMLString({ href, download: name })}>${label}</a>`
          } <span class="attached-size">${escape(size)}</span></div>`
        },
      },
      markMapping: {
        textStyle: ({ mark, children }) => {
          const colour = allowedColour(mark.attrs['color'])
          const inner = serializeChildrenToHTMLString(children)
          return colour === undefined
            ? inner
            : `<span${serializeAttrsToHTMLString({ style: `color: ${colour}` })}>${inner}</span>`
        },
        highlight: ({ children }) => `<mark>${serializeChildrenToHTMLString(children)}</mark>`,
      },
      unhandledNode: () => '',
      unhandledMark: ({ children }) => serializeChildrenToHTMLString(children),
    },
  })
