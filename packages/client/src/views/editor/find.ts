// Find and replace in the open document (FR-F-09), as the prototype's find bar: the words found drawn by a
// decoration of ours, never part of the text, the current one apart; found again on every change, whoever made it;
// replaced in one transaction of the editor, so kept, versioned and shared as any edit (AC-F-09-1).
import { Extension, type Editor } from '@tiptap/core'
import type { Node } from '@tiptap/pm/model'
import { Plugin, PluginKey, type EditorState, type Transaction } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'

export interface Match {
  readonly from: number
  readonly to: number
}

const escaped = (text: string) => text.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`)

// Where the words are, whatever their case, in the order of the text.
// ponytail: searched text node by text node, so a word half in bold is not found; join each block's text if missed.
export const matchesIn = (doc: Node, query: string): readonly Match[] => {
  if (query === '') return []
  const pattern = new RegExp(escaped(query), 'giu')
  const found: Match[] = []
  doc.descendants((node, at) => {
    if (node.text === undefined) return
    for (const match of node.text.matchAll(pattern))
      found.push({ from: at + match.index, to: at + match.index + match[0].length })
  })
  return found
}

// The matches given replaced by the text, the last first so the earlier positions still hold.
export const replacing = (
  state: EditorState,
  matches: readonly Match[],
  text: string,
): Transaction =>
  matches.toReversed().reduce((tr, { from, to }) => tr.insertText(text, from, to), state.tr)

export interface Found {
  readonly query: string
  readonly matches: readonly Match[]
  // The index of the current match.
  readonly at: number
}

const key = new PluginKey<Found>('find')
const nothing: Found = { query: '', matches: [], at: 0 }
const isAsked = (value: unknown): value is { query: string; at: number } =>
  typeof value === 'object' &&
  value !== null &&
  typeof Reflect.get(value, 'query') === 'string' &&
  typeof Reflect.get(value, 'at') === 'number'

const findIn = (doc: Node, query: string, at: number): Found => {
  const matches = matchesIn(doc, query)
  return { query, matches, at: Math.max(0, Math.min(at, matches.length - 1)) }
}

export const finding = Extension.create({
  name: 'find',
  addProseMirrorPlugins: () => [
    new Plugin<Found>({
      key,
      state: {
        init: () => nothing,
        apply: (tr, was, _old, now) => {
          const asked: unknown = tr.getMeta(key)
          if (isAsked(asked)) return findIn(now.doc, asked.query, asked.at)
          return tr.docChanged ? findIn(now.doc, was.query, was.at) : was
        },
      },
      props: {
        decorations: (state) => {
          const found = key.getState(state)
          return found === undefined || found.matches.length === 0
            ? undefined
            : DecorationSet.create(
                state.doc,
                found.matches.map(({ from, to }, index) =>
                  Decoration.inline(from, to, {
                    class: index === found.at ? 'find-match current' : 'find-match',
                  }),
                ),
              )
        },
      },
    }),
  ],
})

export const foundIn = (editor: Editor): Found => key.getState(editor.state) ?? nothing

// The words to find, or the current match, changed: found and drawn again, the current one shown.
export const find = (editor: Editor, query: string, at: number): void => {
  if (editor.isDestroyed) return
  editor.view.dispatch(editor.state.tr.setMeta(key, { query, at }))
  const current = foundIn(editor).matches[foundIn(editor).at]
  if (current === undefined) return
  const { node } = editor.view.domAtPos(current.from)
  const element = node instanceof Element ? node : node.parentElement
  element?.scrollIntoView({ block: 'center' })
}

// The current match, or every match, replaced as one edit; the words found again after it.
export const replace = (editor: Editor, text: string, every: boolean): void => {
  const { matches, at } = foundIn(editor)
  const chosen = every ? matches : matches.slice(at, at + 1)
  if (chosen.length > 0) editor.view.dispatch(replacing(editor.state, chosen, text))
}

// Done finding: nothing drawn.
export const stopFinding = (editor: Editor): void => {
  if (!editor.isDestroyed) editor.view.dispatch(editor.state.tr.setMeta(key, nothing))
}

// What is found, told again after every transaction; stopped by the returned function.
export const followFound = (editor: Editor, onFound: (found: Found) => void): (() => void) => {
  const update = () => {
    onFound(foundIn(editor))
  }
  update()
  editor.on('transaction', update)
  return () => {
    editor.off('transaction', update)
  }
}

// Ctrl+F (Cmd+F) pressed anywhere in the page, the browser's own find kept from it, until stopped.
export const onFindKeys = (listener: () => void): (() => void) => {
  const stop = new AbortController()
  globalThis.addEventListener(
    'keydown',
    (event) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'f') return
      event.preventDefault()
      listener()
    },
    { signal: stop.signal },
  )
  return () => {
    stop.abort()
  }
}
