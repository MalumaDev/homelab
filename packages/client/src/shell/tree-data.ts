// What the sidebar's trees show of the server's collections and documents (FR-A-13, FR-F-06).
import type { Collection, DocumentSummary } from '@homelab/contract/content'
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
  may: { add: collection.role !== 'reader', rename: false, move: false },
})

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
