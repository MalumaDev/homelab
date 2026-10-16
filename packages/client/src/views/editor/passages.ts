// Comments' passages in the editor (FR-E-01, FR-E-04; decision-26 point 3): each thread's passage resolved in
// the shared document and marked with a decoration, never a mark; reached from the text by pointer or keyboard;
// the threads whose passage is gone told to the container as detached. Resolved only once the document is
// synced (decision-26 point 6), and again on every change that came through Yjs (another person's, an undo); a
// change typed here reaches Yjs only after the editor has drawn it, so the decorations follow it through the
// editor's own mapping. The new comment's passage is made from the selection.
import { passageOf, resolvePassage, type Passage } from '@homelab/editor-schema/anchor'
import { Extension, type Editor } from '@tiptap/core'
import { Plugin, PluginKey, type EditorState } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { ProsemirrorBinding, ySyncPluginKey } from '@tiptap/y-tiptap'

export interface Marked {
  readonly id: string
  readonly passage: Passage
  // Its name for assistive technology, such as its first words and how many comments it holds.
  readonly label: string
}

// What is drawn, given by the container whenever it changes (`showPassages`).
export interface Shown {
  readonly threads: readonly Marked[]
  readonly active: string | undefined
  readonly synced: boolean
}

export interface PassageEvents {
  // A passage reached from the text: by keyboard, the thread takes the focus.
  readonly onGo: (threadId: string, byKeyboard: boolean) => void
  readonly onDetached: (threadIds: ReadonlySet<string>) => void
}

interface Drawn {
  readonly shown: Shown
  readonly decorations: DecorationSet
}

const nothing: Shown = { threads: [], active: undefined, synced: false }
const key = new PluginKey<Drawn>('passages')
const isShown = (value: unknown): value is Shown =>
  typeof value === 'object' &&
  value !== null &&
  Array.isArray(Reflect.get(value, 'threads')) &&
  typeof Reflect.get(value, 'synced') === 'boolean'

const bindingOf = (state: EditorState): ProsemirrorBinding | undefined => {
  const sync: unknown = ySyncPluginKey.getState(state)
  const binding: unknown =
    typeof sync === 'object' && sync !== null ? Reflect.get(sync, 'binding') : undefined
  return binding instanceof ProsemirrorBinding ? binding : undefined
}

// Where a passage is now, or undefined while it cannot be told or once it is detached.
const rangeIn = (state: EditorState, passage: Passage) => {
  const binding = bindingOf(state)
  if (binding === undefined) return undefined
  const range = resolvePassage(binding.doc, binding.mapping, passage)
  return range === null || range.to > state.doc.content.size ? undefined : range
}

export const passageRange = (editor: Editor, passage: Passage) => rangeIn(editor.state, passage)

// The selection as a new comment's passage, with the words on it; undefined when nothing is selected.
export const selectedPassage = (editor: Editor): Passage | undefined => {
  const { from, to, empty } = editor.state.selection
  const binding = bindingOf(editor.state)
  const quote = editor.state.doc.textBetween(from, to, ' ').trim()
  if (empty || binding === undefined || quote === '') return undefined
  return passageOf(binding.doc, binding.mapping, from, to, quote)
}

const threadAt = (target: EventTarget | null): string | undefined => {
  const element = target instanceof Element ? target.closest('[data-thread]') : null
  return element?.getAttribute('data-thread') ?? undefined
}

// Whether a change came from Yjs (y-tiptap's sync marks it so), which then already holds it.
const fromYjs = (meta: unknown): boolean =>
  typeof meta === 'object' && meta !== null && Reflect.get(meta, 'isChangeOrigin') === true

const draw = (state: EditorState, shown: Shown): Drawn => ({
  shown,
  decorations: !shown.synced
    ? DecorationSet.empty
    : DecorationSet.create(
        state.doc,
        shown.threads.flatMap(({ id, passage, label }) => {
          const range = rangeIn(state, passage)
          return range === undefined
            ? []
            : [
                Decoration.inline(
                  range.from,
                  range.to,
                  {
                    class: id === shown.active ? 'comment-anchor active' : 'comment-anchor',
                    'data-thread': id,
                    role: 'button',
                    tabindex: '0',
                    'aria-label': label,
                  },
                  { thread: id },
                ),
              ]
        }),
      ),
})

const same = (one: ReadonlySet<string>, other: ReadonlySet<string>): boolean =>
  one.size === other.size && [...one].every((id) => other.has(id))

export const passages = (events: PassageEvents) =>
  Extension.create({
    name: 'passages',
    addProseMirrorPlugins: () => {
      let told: ReadonlySet<string> = new Set()
      return [
        new Plugin<Drawn>({
          key,
          state: {
            init: () => ({ shown: nothing, decorations: DecorationSet.empty }),
            apply: (tr, was, _old, now) => {
              const meta: unknown = tr.getMeta(key)
              if (isShown(meta)) return draw(now, meta)
              if (!tr.docChanged) return was
              if (fromYjs(tr.getMeta(ySyncPluginKey))) return draw(now, was.shown)
              return { shown: was.shown, decorations: was.decorations.map(tr.mapping, tr.doc) }
            },
          },
          props: {
            decorations: (state) => key.getState(state)?.decorations,
            handleDOMEvents: {
              click: (_view, event) => {
                const id = threadAt(event.target)
                if (id !== undefined) events.onGo(id, false)
                return false
              },
              keydown: (_view, event) => {
                const id = event.key === 'Enter' ? threadAt(event.target) : undefined
                if (id === undefined) return false
                event.preventDefault()
                events.onGo(id, true)
                return true
              },
            },
          },
          // The threads drawn nowhere, once synced, are detached.
          view: () => ({
            update: (view) => {
              const drawn = key.getState(view.state)
              if (drawn === undefined || !drawn.shown.synced) return
              const marked = new Set(
                drawn.decorations.find().map((each): unknown => Reflect.get(each.spec, 'thread')),
              )
              const detached = new Set(
                drawn.shown.threads.filter(({ id }) => !marked.has(id)).map(({ id }) => id),
              )
              if (same(detached, told)) return
              told = detached
              events.onDetached(detached)
            },
          }),
        }),
      ]
    },
  })

// The container's threads, the active one, or whether the document is synced changed: drawn again.
export const showPassages = (editor: Editor, shown: Shown): void => {
  if (!editor.isDestroyed) editor.view.dispatch(editor.state.tr.setMeta(key, shown))
}
