// What the sidebar's trees show of the server's collections and documents (FR-A-13, FR-F-06).
import type { Collection, DocumentSummary } from '@homelab/contract/content'
import type { Position } from '@homelab/contract/order'
import type { DropOperation } from 'react-aria-components'
import type { TreeNode } from './sidebar-tree.tsx'

// A collection's top level and a document's children are cached apart, as the screens read them.
export const listKeyOf = (id: string, isCollection: boolean): readonly string[] =>
  isCollection ? ['documents', id] : ['children', id]

export const collectionNode = (collection: Collection): TreeNode => ({
  id: collection.id,
  title: collection.name,
  kind: 'collection',
  href: `/collections/${encodeURIComponent(collection.id)}`,
  // ponytail: a collection always shows its arrow; opening an empty one shows nothing.
  hasChildren: true,
  icon: collection.icon,
  // Every member orders their own collections, readers too (FR-B-22).
  may: { add: collection.role !== 'reader', rename: false, move: true },
})

// Where a collection moved a place up (-1) or down (1) goes: before the one above it, or after the one
// below; at either end, nowhere (FR-B-22).
export const neighbour = (
  ids: readonly string[],
  id: string,
  by: -1 | 1,
): { readonly target: string; readonly position: Position } | undefined => {
  const target = ids[ids.indexOf(id) + by]
  return ids.includes(id) && target !== undefined
    ? { target, position: by < 0 ? 'before' : 'after' }
    : undefined
}

export const documentNode = (document: DocumentSummary): TreeNode => ({
  id: document.id,
  title: document.title,
  kind: 'document',
  href: `/documents/${encodeURIComponent(document.id)}`,
  hasChildren: document.hasChildren,
  icon: document.icon,
  may: { add: document.editable, rename: document.editable, move: document.editable },
})

// The collection or document a page shows, from its address.
export const currentItem = (pathname: string): string | undefined => {
  const id = /^\/(?:collections|documents)\/([^/]+)/.exec(pathname)?.[1]
  return id === undefined ? undefined : decodeURIComponent(id)
}

export const documentKey = (id: string): readonly string[] => ['document', id]

export const kinds = { shared: 'shared', personal: 'personal' } as const

// What React Aria's drag and drop is told for collections: values, not words of the interface (FR-B-22).
export const dragType = 'text/plain'
export const moveOnly: DropOperation[] = ['move']
export const dropOperation = (allowed: boolean): DropOperation => (allowed ? 'move' : 'cancel')

// A share link's page, shown without the shell (FR-A-16); the desktop app's connections too (FR-G-26).
export const isPublicPage = (pathname: string): boolean =>
  pathname.startsWith('/s/') ||
  ['/signed-out', '/sign-in', '/setup', '/connections'].includes(pathname)

// What an archived, trashed, restored or deleted document changes on the screens: itself, the tree's
// lists, the archive and the trash (FR-B-07).
export const lifecycleKeys = (documentId: string): readonly (readonly string[])[] => [
  ['document', documentId],
  ['documents'],
  ['children'],
  ['status-list'],
]

// A document's statuses, as the server names them (FR-B-07).
export const statuses = { active: 'active', archived: 'archived', trashed: 'trashed' } as const

// The cache key of a document's live link (FR-A-15).
export const shareKey = (documentId: string): readonly string[] => ['share', documentId]

export type DropPosition = 'before' | 'after' | 'on'

// What the sidebar knows of where things are: each loaded document's place, and whether the member may put
// documents under each document and at each collection's top (FR-B-04).
export interface Layout {
  readonly collections: ReadonlyMap<
    string,
    { readonly title: string; readonly canHold: boolean; readonly shared: boolean }
  >
  readonly documents: ReadonlyMap<
    string,
    {
      readonly title: string
      readonly collection: string
      readonly parent: string | null
      readonly index: number
      readonly canHold: boolean
    }
  >
}

// Where a dragged document lands: its new parent (none for the collection's top), its index among the new
// siblings as the server counts it, and whether the move asks first, naming the destination (FR-B-23).
// Undefined where it may not go: into itself or its children, another collection, among collections, or
// where the member may only read (FR-B-05).
export const placement = (
  layout: Layout,
  moved: string,
  target: string,
  position: DropPosition,
):
  | {
      readonly parentId: string | null
      readonly collectionId: string
      readonly index: number
      readonly asks: boolean
      // Into another collection: the people who may read it can change (FR-B-23).
      readonly warns: boolean
      readonly destination: string
    }
  | undefined => {
  const from = layout.documents.get(moved)
  if (from === undefined) return undefined
  // Into another collection only from a shared one to a shared one (FR-B-05).
  const reachable = (collection: string): boolean =>
    collection === from.collection ||
    (layout.collections.get(from.collection)?.shared === true &&
      layout.collections.get(collection)?.shared === true)
  const collection = layout.collections.get(target)
  if (collection !== undefined) {
    // A collection's own row takes a document at its top level, last; never beside it.
    if (position !== 'on' || !reachable(target) || !collection.canHold) return undefined
    const warns = target !== from.collection
    return {
      parentId: null,
      collectionId: target,
      index: last,
      asks: from.parent !== null || warns,
      warns,
      destination: collection.title,
    }
  }
  const to = layout.documents.get(target)
  if (to === undefined || !reachable(to.collection)) return undefined
  const parentId = position === 'on' ? target : to.parent
  // Never into itself or anything under it.
  for (
    let at: string | null = parentId;
    at !== null;
    at = layout.documents.get(at)?.parent ?? null
  ) {
    if (at === moved) return undefined
  }
  const holder =
    parentId === null ? layout.collections.get(to.collection) : layout.documents.get(parentId)
  if (holder === undefined || !holder.canHold) return undefined
  const warns = to.collection !== from.collection
  // ponytail: counted among the siblings shown; archived or trashed ones also count on the server, so a drop
  // beside them may land a place off. A move relative to a sibling, as for collections, when it matters.
  const index =
    position === 'on'
      ? last
      : to.index +
        (position === 'after' ? 1 : 0) -
        (to.parent === from.parent && !warns && from.index < to.index ? 1 : 0)
  return {
    parentId,
    collectionId: to.collection,
    index,
    asks: parentId !== from.parent || warns,
    warns,
    destination: holder.title,
  }
}

// Last among the new siblings: the server places an index past the end there.
const last = 1_000_000

// A document's previous and next among its siblings, in the editors' order (FR-F-07).
export const around = <T extends { readonly id: string }>(
  list: readonly T[],
  id: string,
): { readonly previous?: T; readonly next?: T } => {
  const at = list.findIndex((each) => each.id === id)
  if (at < 0) return {}
  const previous = list[at - 1]
  const next = list[at + 1]
  return {
    ...(previous === undefined ? {} : { previous }),
    ...(next === undefined ? {} : { next }),
  }
}
