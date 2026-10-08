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

// A share link's page, shown without the shell (FR-A-16).
export const isPublicPage = (pathname: string): boolean => pathname.startsWith('/s/')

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
