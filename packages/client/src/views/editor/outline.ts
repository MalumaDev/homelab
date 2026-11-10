// A document's outline (FR-F-07): its headings as the editor holds them, and the one being read.
import type { Node } from '@tiptap/pm/model'
import type { Editor } from '@tiptap/react'

export interface Heading {
  readonly level: number
  readonly text: string
  // Where the heading starts in the editor's document.
  readonly at: number
}

// Every heading with words, in its order; an empty one has nothing to show.
export const headingsOf = (doc: Node): readonly Heading[] => {
  const headings: Heading[] = []
  doc.descendants((node, at) => {
    if (node.type.name !== 'heading') return true
    const level: unknown = node.attrs['level']
    if (node.textContent.trim() !== '' && typeof level === 'number')
      headings.push({ level, text: node.textContent, at })
    return false
  })
  return headings
}

// The heading being read: the last whose top has passed the reading line, none before the first (AC-F-07-2).
export const readingAt = (tops: readonly number[], line: number): number | undefined => {
  const passed = tops.findLastIndex((top) => top <= line)
  return passed < 0 ? undefined : passed
}

// Values the outline needs that are not words of the interface (frontend.md: the translation lint checks every
// word of the views).
export const rails = { comments: 'comments', outline: 'outline', linked: 'linked' } as const
export type Rail = (typeof rails)[keyof typeof rails]
export const readingMark = { 'aria-current': 'location' } as const

// A heading the member chose, the cursor put at its start, then shown at the top of the window: WebKit scrolls
// to where the cursor was as the text takes the focus.
export const showHeading = (editor: Editor, at: number): void => {
  editor.commands.focus(at + 1, { scrollIntoView: false })
  const drawn = editor.view.nodeDOM(at)
  if (drawn instanceof HTMLElement) drawn.scrollIntoView({ block: 'start' })
}

// Where each heading's top is in the window now; one not drawn is below everything.
export const headingTops = (editor: Editor, headings: readonly Heading[]): readonly number[] =>
  headings.map((heading) => {
    const drawn = editor.view.nodeDOM(heading.at)
    return drawn instanceof HTMLElement ? drawn.getBoundingClientRect().top : Infinity
  })

// The headings again whenever the text changes; stopped by the returned function.
export const followHeadings = (
  editor: Editor,
  onHeadings: (headings: readonly Heading[]) => void,
): (() => void) => {
  const update = () => {
    onHeadings(headingsOf(editor.state.doc))
  }
  update()
  editor.on('update', update)
  return () => {
    editor.off('update', update)
  }
}

// Told of any scrolling in the page, once a frame, until stopped.
export const onScrolling = (listener: () => void): (() => void) => {
  let frame = 0
  const read = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(listener)
  }
  read()
  const stop = new AbortController()
  globalThis.addEventListener('scroll', read, { passive: true, capture: true, signal: stop.signal })
  return () => {
    cancelAnimationFrame(frame)
    stop.abort()
  }
}

// An element kept in sight inside its scrolling list.
export const keepInSight = (element: Element | undefined): void => {
  element?.scrollIntoView({ block: 'nearest' })
}
