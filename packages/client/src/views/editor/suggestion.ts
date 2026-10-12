// A list opened by a character typed in the editor ("/" for blocks, "@" for people), as in the agreed
// prototype; Tiptap's suggestion finds the query, and the list itself is ours, a listbox the keyboard drives
// (decision-21: Tiptap's has no accessibility of its own). What the list shows is handed to React.
import { Extension, type Editor, type Range } from '@tiptap/core'
import { PluginKey } from '@tiptap/pm/state'
import { Suggestion } from '@tiptap/suggestion'

export interface Picking<Item> {
  readonly items: readonly Item[]
  readonly index: number
  // Where the typed character is on the screen, to place the list under it.
  readonly at: { readonly left: number; readonly bottom: number }
  readonly choose: (item: Item) => void
}

interface SuggestionMenuOptions<Item> {
  readonly name: string
  readonly char: string
  readonly find: (query: string) => readonly Item[] | Promise<readonly Item[]>
  readonly apply: (editor: Editor, range: Range, item: Item) => void
  // The list as it is now, or undefined once it closes.
  readonly onChange: (picking: Picking<Item> | undefined) => void
}

export const suggestionMenu = <Item>(options: SuggestionMenuOptions<Item>) =>
  Extension.create({
    name: options.name,

    addProseMirrorPlugins() {
      let shown: Picking<Item> | undefined
      const show = (next: Picking<Item> | undefined) => {
        shown = next
        options.onChange(next)
      }
      // The list as Tiptap reports it, its first option active.
      const update = (props: {
        readonly items: readonly Item[]
        readonly command: (item: Item) => void
        readonly clientRect?: (() => DOMRect | null) | null
      }) => {
        const rect = props.clientRect?.()
        show({
          items: props.items,
          index: 0,
          at: { left: rect?.left ?? 0, bottom: rect?.bottom ?? 0 },
          choose: props.command,
        })
      }
      return [
        Suggestion<Item, Item>({
          editor: this.editor,
          pluginKey: new PluginKey(options.name),
          char: options.char,
          items: async ({ query }) => [...(await options.find(query))],
          command: ({ editor, range, props }) => {
            options.apply(editor, range, props)
          },
          render: () => {
            return {
              onStart: update,
              onUpdate: update,
              onKeyDown: ({ event }) => {
                if (shown === undefined) return false
                const count = shown.items.length
                if (event.key === 'Escape') {
                  show(undefined)
                  return true
                }
                if (count === 0) return false
                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                  const step = event.key === 'ArrowDown' ? 1 : count - 1
                  show({ ...shown, index: (shown.index + step) % count })
                  return true
                }
                if (event.key === 'Enter') {
                  const item = shown.items[shown.index]
                  if (item !== undefined) shown.choose(item)
                  return true
                }
                return false
              },
              onExit: () => {
                show(undefined)
              },
            }
          },
        }),
      ]
    },
  })
