// A tree of collections and their documents, as in the agreed prototype (frontend.md §6): arrows move,
// Right opens and Left closes, Enter opens the item, and "…", Shift+F10 or the menu key show what the
// member may do with it, nothing more (FR-A-13, FR-F-06). Long titles: FR-F-11. A collection or a
// document is dragged by its handle only, never by the rest of its row, so it is not moved by accident
// (FR-B-22, FR-B-23).
import { Trans, useLingui } from '@lingui/react/macro'
import type { Icon } from '@homelab/contract/icons'
import { ChevronRight, Ellipsis, GripVertical } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ReactElement } from 'react'
import {
  Button,
  Collection,
  DropIndicator,
  Menu,
  MenuItem,
  MenuTrigger,
  Popover,
  Tree,
  TreeItem,
  TreeItemContent,
  useDragAndDrop,
  type Key,
} from 'react-aria-components'
import { ItemIcon } from '../ui/item-icon.tsx'
import { dragType, dropOperation, moveOnly, type DropPosition } from './tree-data.ts'
import { useMenuKey } from './tree-keys.ts'
import { EmojiText } from '../ui/emoji-text.tsx'

export interface TreeNode {
  readonly id: string
  readonly title: string
  readonly kind: 'collection' | 'document'
  readonly href: string
  readonly hasChildren: boolean
  // What the member may do here; the menu offers nothing else.
  readonly may: { readonly add: boolean; readonly rename: boolean; readonly move: boolean }
  // Its icon, or none for the default (FR-B-20).
  readonly icon: Icon | null
}

export type TreeAction = 'add' | 'rename' | 'up' | 'down' | 'archive' | 'trash'

interface SidebarTreeProps {
  readonly label: string
  readonly nodes: readonly TreeNode[]
  // A node's children once loaded; undefined while they are not.
  readonly childrenOf: (id: string) => readonly TreeNode[] | undefined
  readonly expanded: ReadonlySet<Key>
  readonly onExpandedChange: (keys: Set<Key>) => void
  readonly current?: string
  readonly onAction: (node: TreeNode, action: TreeAction) => void
  // Whether a dragged row may land before, after or on another, and what then happens; without them,
  // nothing is dragged (FR-B-22, FR-B-23).
  readonly canDrop?: (moved: string, target: string, position: DropPosition) => boolean
  readonly onDrop?: (moved: string, target: string, position: DropPosition) => void
}

// A title too long for its row scrolls to its end while pointed at or focused (FR-F-11); with reduced
// motion asked for, or wrapped titles chosen, the stylesheet shows it whole instead.
const Title = ({ title, moving }: { readonly title: string; readonly moving: boolean }) => {
  const ref = useRef<HTMLSpanElement>(null)
  const [shift, setShift] = useState(0)
  useLayoutEffect(() => {
    const span = ref.current
    setShift(moving && span !== null ? span.scrollWidth - span.clientWidth : 0)
  }, [moving])
  return (
    <span
      ref={ref}
      className="tree-title min-w-0 flex-1"
      data-scrolling={shift > 0 ? '' : undefined}
      style={
        shift > 0
          ? {
              ['--shift' as string]: `${shift}px`,
              ['--duration' as string]: `${Math.max(2, shift / 40)}s`,
            }
          : undefined
      }
    >
      <EmojiText text={title} />
    </span>
  )
}

const ItemMenu = ({
  node,
  isOpen,
  onOpenChange,
  onAction,
}: {
  readonly node: TreeNode
  readonly isOpen: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly onAction: (action: TreeAction) => void
}) => {
  const { t } = useLingui()
  const { title } = node
  const items: { id: TreeAction; label: string }[] = [
    ...(node.may.add
      ? [
          {
            id: 'add' as const,
            label: node.kind === 'collection' ? t`New document` : t`New document inside`,
          },
        ]
      : []),
    ...(node.may.rename ? [{ id: 'rename' as const, label: t`Rename` }] : []),
    ...(node.may.move
      ? [
          { id: 'up' as const, label: t`Move up` },
          { id: 'down' as const, label: t`Move down` },
        ]
      : []),
    // An editor archives a document or moves it to the trash, its children with it (FR-B-07, FR-B-09).
    ...(node.kind === 'document' && node.may.rename
      ? [
          { id: 'archive' as const, label: t`Archive` },
          { id: 'trash' as const, label: t`Move to trash` },
        ]
      : []),
  ]
  if (items.length === 0) return null
  return (
    <MenuTrigger isOpen={isOpen} onOpenChange={onOpenChange}>
      <Button
        aria-label={t`Actions for ${title}`}
        excludeFromTabOrder
        className="tree-more grid size-6 shrink-0 place-items-center rounded-control text-muted outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"
      >
        <Ellipsis size={16} aria-hidden />
      </Button>
      <Popover className="min-w-44 rounded-panel border border-line bg-raised p-1 text-ink shadow-raise">
        <Menu
          items={items}
          className="outline-none"
          onAction={(key) => {
            const chosen = items.find((item) => item.id === key)
            if (chosen !== undefined) onAction(chosen.id)
          }}
        >
          {(item) => (
            <MenuItem
              className={`cursor-pointer rounded-control px-2 py-1.5 text-[14px] outline-none data-[focused]:bg-sunken ${item.id === 'trash' ? 'text-danger' : ''}`}
            >
              {item.label}
            </MenuItem>
          )}
        </Menu>
      </Popover>
    </MenuTrigger>
  )
}

// A row's children; until they are loaded, one row that says so, since React Aria opens a row only when it
// holds rows (S2a step 11: a collection could not be opened by keyboard before its documents arrived).
const Children = ({
  id,
  loaded,
  item,
}: {
  readonly id: string
  readonly loaded: readonly TreeNode[] | undefined
  readonly item: (node: TreeNode) => ReactElement
}) => {
  const { t } = useLingui()
  return loaded === undefined ? (
    <TreeItem id={`${id}/loading`} textValue={t`Loading…`} isDisabled>
      <TreeItemContent>
        <p className="py-1 pl-12 text-[13px] text-muted">
          <Trans>Loading…</Trans>
        </p>
      </TreeItemContent>
    </TreeItem>
  ) : (
    <Collection items={loaded}>{item}</Collection>
  )
}

export const SidebarTree = ({
  label,
  nodes,
  childrenOf,
  expanded,
  onExpandedChange,
  current,
  onAction,
  canDrop,
  onDrop,
}: SidebarTreeProps) => {
  const { t } = useLingui()
  const [menuFor, setMenuFor] = useState<string | null>(null)
  const tree = useMenuKey(setMenuFor)
  const draggable = canDrop !== undefined && onDrop !== undefined
  // Whether the press that may start a drag began on a handle (FR-B-22), and the row being dragged.
  const onHandle = useRef(false)
  const dragged = useRef<string | null>(null)
  const { dragAndDropHooks } = useDragAndDrop({
    isDisabled: !draggable,
    getItems: (keys) => [...keys].map((key) => ({ [dragType]: String(key) })),
    getAllowedDropOperations: () => moveOnly,
    onDragStart: (event) => {
      dragged.current = [...event.keys].map(String)[0] ?? null
    },
    onDragEnd: () => {
      dragged.current = null
    },
    getDropOperation: (target) =>
      dropOperation(
        target.type === 'item' &&
          dragged.current !== null &&
          (canDrop?.(dragged.current, String(target.key), target.dropPosition) ?? false),
      ),
    onMove: (event) => {
      const moved = [...event.keys].map(String)[0]
      if (moved !== undefined) onDrop?.(moved, String(event.target.key), event.target.dropPosition)
    },
    renderDropIndicator: (target) => (
      <DropIndicator target={target} className="h-0.5 rounded-full data-[drop-target]:bg-accent" />
    ),
  })
  const item = (node: TreeNode) => (
    <TreeItem
      id={node.id}
      textValue={node.title}
      href={node.href}
      hasChildItems={node.hasChildren}
      className="group outline-none"
      // A right click, the menu key, or Shift+F10 where the browser turns it into a context menu.
      onContextMenu={(event) => {
        event.preventDefault()
        setMenuFor(node.id)
      }}
    >
      <TreeItemContent>
        {({ isExpanded, isFocused, isFocusVisible, isHovered, level }) => (
          <div
            aria-current={current === node.id ? 'page' : undefined}
            className={`flex min-h-(--row) cursor-pointer items-center gap-1 rounded-control pr-1 hover:bg-sunken aria-[current=page]:bg-selection aria-[current=page]:font-semibold ${isFocusVisible ? 'outline-2 -outline-offset-2 outline-accent' : ''}`}
            style={{ paddingLeft: `${4 + (level - 1) * 16}px` }}
          >
            {draggable && node.may.move ? (
              // The keyboard and screen readers drag through React Aria's drag button; the mouse through
              // the grip over it, a plain element, since WebKit starts no drag from inside a button. The
              // tree drags only from the grip.
              <span className="relative grid size-5 shrink-0 place-items-center opacity-0 group-hover:opacity-100 group-data-[focused]:opacity-100 has-[:focus-visible]:opacity-100">
                <Button
                  slot="drag"
                  aria-label={t`Drag ${node.title}`}
                  className="size-5 rounded-control outline-none focus-visible:ring-2 focus-visible:ring-accent"
                />
                <span
                  data-drag-handle
                  aria-hidden
                  className="absolute inset-0 grid cursor-grab place-items-center text-muted"
                >
                  <GripVertical size={14} />
                </span>
              </span>
            ) : null}
            <span className="grid size-5 shrink-0 place-items-center text-muted">
              {node.hasChildren ? (
                <Button
                  slot="chevron"
                  excludeFromTabOrder
                  aria-hidden
                  className="grid place-items-center"
                >
                  <ChevronRight
                    size={14}
                    className={`transition-transform motion-reduce:transition-none ${isExpanded ? 'rotate-90' : ''}`}
                  />
                </Button>
              ) : null}
            </span>
            <ItemIcon icon={node.icon} folder={node.kind === 'collection' || node.hasChildren} />
            <Title title={node.title} moving={isFocused || isHovered} />
            <span className="opacity-0 group-hover:opacity-100 group-data-[focused]:opacity-100 has-[[aria-expanded=true]]:opacity-100">
              <ItemMenu
                node={node}
                isOpen={menuFor === node.id}
                onOpenChange={(open) => {
                  setMenuFor(open ? node.id : null)
                }}
                onAction={(action) => {
                  onAction(node, action)
                }}
              />
            </span>
          </div>
        )}
      </TreeItemContent>
      {node.hasChildren ? <Children id={node.id} loaded={childrenOf(node.id)} item={item} /> : null}
    </TreeItem>
  )
  return (
    // A mouse drag counts only when it began on a handle (FR-B-22).
    <div
      onPointerDownCapture={(event) => {
        onHandle.current =
          event.target instanceof Element && event.target.closest('[data-drag-handle]') !== null
      }}
      onDragStartCapture={(event) => {
        if (onHandle.current) return
        event.preventDefault()
        event.stopPropagation()
      }}
    >
      <Tree
        ref={tree}
        aria-label={label}
        dragAndDropHooks={dragAndDropHooks}
        items={nodes}
        expandedKeys={expanded}
        onExpandedChange={onExpandedChange}
        // Rows are cached by item; these change what a row shows.
        dependencies={[menuFor, current, childrenOf]}
        className="outline-none"
        renderEmptyState={() => (
          <p className="px-2 text-[13px] text-muted">
            <Trans>Nothing here yet.</Trans>
          </p>
        )}
      >
        {item}
      </Tree>
    </div>
  )
}
