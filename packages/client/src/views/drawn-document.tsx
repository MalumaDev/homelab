// A document drawn from its JSON as React elements, for the share link's page (FR-A-16, FR-B-24, decision-24
// point 2): each element by the editor's own `renderHTML`, with the rules of the HTML export (render.ts) for
// what depends on where it is drawn: attachments' addresses, Twemoji, and only the editor's colours. No HTML
// string reaches the page. A view.
import type { DocumentContent } from '@homelab/contract/document-content'
import { extensionsFor, fullProfile } from '@homelab/editor-schema/profiles'
import { allowedColour, fileParts, type Drawing } from '@homelab/editor-schema/render'
import { renderToReactElement } from '@tiptap/static-renderer/pm/react'

type Options = NonNullable<Parameters<typeof renderToReactElement>[0]['options']>
import { useMemo, type ReactNode } from 'react'
import { EmojiText } from '../ui/emoji-text.tsx'

const textOf = (value: unknown): string => (typeof value === 'string' ? value : '')

// How each element that depends on where it is drawn is drawn, for one drawing's addresses.
const optionsFor = (drawing: Drawing): Options => ({
  nodeMapping: {
    // The page's own Twemoji drawings, as everywhere in the product (FR-C-15).
    text: ({ node }) => <EmojiText text={node.text ?? ''} />,
    image: ({ node }) => (
      <img
        src={drawing.image(textOf(node.attrs['attachmentId']))}
        alt={textOf(node.attrs['alt'])}
        className="attached-image"
      />
    ),
    // A task's box, read-only, named by the task's own words, as in render.ts.
    taskItem: ({ node, children }) => (
      <li data-type="taskItem" data-checked={String(node.attrs['checked'] === true)}>
        <label>
          <input
            type="checkbox"
            aria-label={node.textContent}
            disabled
            defaultChecked={node.attrs['checked'] === true}
          />
          <span />
        </label>
        <div>{children}</div>
      </li>
    ),
    attachment: ({ node }) => {
      const { name, href, size } = fileParts(node.attrs, drawing)
      return (
        <div className="attached-file" data-type="attachment">
          {href === undefined ? (
            <span>{name}</span>
          ) : (
            <a href={href} download={name}>
              {name}
            </a>
          )}{' '}
          <span className="attached-size">{size}</span>
        </div>
      )
    },
  },
  markMapping: {
    textStyle: ({ mark, children }): ReactNode => {
      const colour = allowedColour(mark.attrs['color'])
      return colour === undefined ? children : <span style={{ color: colour }}>{children}</span>
    },
    highlight: ({ children }) => <mark>{children}</mark>,
  },
  unhandledNode: () => null,
  unhandledMark: ({ children }): ReactNode => children,
})

export const DrawnDocument = ({
  content,
  drawing,
}: {
  readonly content: Readonly<DocumentContent>
  readonly drawing: Drawing
}) => {
  const drawn = useMemo(
    (): ReactNode =>
      renderToReactElement({
        extensions: extensionsFor(fullProfile),
        content,
        options: optionsFor(drawing),
      }),
    [content, drawing],
  )
  return <div className="document-body">{drawn}</div>
}
