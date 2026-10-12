// The list a "/" or an "@" opens, under what was typed (FR-C-01), as in the agreed prototype. React Aria's
// listbox draws it with its roles; the focus stays in the text, which the editor's keys drive, and the
// active option is announced through `aria-activedescendant` (WAI-ARIA combobox pattern). A view.
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { ListBox, ListBoxItem } from 'react-aria-components'
import { suggestionBox, suggestionItem } from '../../ui/styles.ts'
import { announce, unannounce } from './blocks.ts'
import type { Picking } from './suggestion.ts'

interface SuggestionListProps<Item> {
  readonly label: string
  readonly picking: Picking<Item>
  // The editor's own element, which owns the list for assistive technology.
  readonly owner: HTMLElement | null
  readonly empty: string
  readonly draw: (item: Item) => { readonly key: string; readonly label: ReactNode }
}

export const SuggestionList = <Item,>({
  label,
  picking,
  owner,
  empty,
  draw,
}: SuggestionListProps<Item>) => {
  const id = useId()
  const list = useRef<HTMLDivElement>(null)
  const drawn = picking.items.map((item) => ({ item, ...draw(item) }))
  const active = drawn[picking.index]?.key
  useEffect(() => {
    if (owner === null) return undefined
    // Announced again whenever the active option changes.
    if (active !== undefined) announce(owner, id, list.current)
    return () => {
      unannounce(owner)
    }
  }, [owner, id, active])
  return (
    <ListBox
      ref={list}
      id={id}
      aria-label={label}
      items={drawn}
      selectionMode="single"
      selectedKeys={active === undefined ? [] : [active]}
      // A press selects; on the option already active it deselects it, which chooses that one.
      onSelectionChange={(keys) => {
        const key = keys === 'all' ? active : ([...keys][0] ?? active)
        const chosen = drawn.find((each) => each.key === key)
        if (chosen !== undefined) picking.choose(chosen.item)
      }}
      renderEmptyState={() => <span className="px-2 py-1.5 text-muted">{empty}</span>}
      className={suggestionBox}
      style={{ left: picking.at.left, top: picking.at.bottom + 4 }}
    >
      {(each) => (
        <ListBoxItem id={each.key} textValue={each.key} className={suggestionItem}>
          {each.label}
        </ListBoxItem>
      )}
    </ListBox>
  )
}
