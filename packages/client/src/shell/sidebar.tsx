// The sidebar: shared and personal collections as trees, their documents loaded as they are opened, and
// what the item menu asks for (FR-B-03 to FR-B-06, FR-F-06). A container: it reads and changes the
// server and hands the trees their data (frontend.md §2).
import type { Collection, CollectionOrder, DocumentStatus } from '@homelab/contract/content'
import { Trans, useLingui } from '@lingui/react/macro'
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Link, type Key } from 'react-aria-components'
import { useLocal } from './capabilities.ts'
import { NewCollectionButton } from './new-collection-dialog.tsx'
import { Archive, House, Trash2 } from 'lucide-react'
import { api } from '../api/client.ts'
import { SidebarTree, type TreeAction, type TreeNode } from './sidebar-tree.tsx'
import { MoveConfirm } from '../views/move-confirm.tsx'
import { TitleDialog } from './title-dialog.tsx'
import {
  collectionNode,
  documentKey,
  documentNode,
  kinds,
  lifecycleKeys,
  statuses,
  listKeyOf,
  neighbour,
  placement,
  type DropPosition,
  type Layout,
} from './tree-data.ts'

// Where a document sits, for moving it up or down among its siblings.
interface Spot {
  readonly listKey: readonly string[]
  readonly parentId: string | null
  readonly index: number
}

type Asking = { readonly node: TreeNode; readonly action: 'add' | 'rename' } | null

// A dragged document waiting for the member to confirm where it goes (FR-B-23).
type Moving = {
  readonly id: string
  readonly title: string
  readonly parentId: string | null
  readonly collectionId: string
  readonly index: number
  readonly warns: boolean
  readonly destination: string
  readonly refused: boolean
} | null

export const Sidebar = ({ current }: { readonly current?: string }) => {
  const { t } = useLingui()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [expanded, setExpanded] = useState<ReadonlySet<Key>>(new Set())
  const [asking, setAsking] = useState<Asking>(null)
  const [moving, setMoving] = useState<Moving>(null)
  const collections = useQuery({ queryKey: ['collections'], queryFn: api.collections })
  const collectionIds = new Set(collections.data?.collections.map((each) => each.id))
  const open = [...expanded].map(String)
  const lists = useQueries({
    queries: open.map((id) => ({
      queryKey: listKeyOf(id, collectionIds.has(id)),
      queryFn: async () => (collectionIds.has(id) ? api.documents(id) : api.children(id)),
    })),
  })
  const children = new Map<string, readonly TreeNode[]>()
  const spots = new Map<string, Spot>()
  for (const [at, id] of open.entries()) {
    const list = lists[at]?.data?.documents
    if (list === undefined) continue
    children.set(id, list.map(documentNode))
    for (const [index, document] of list.entries()) {
      spots.set(document.id, {
        listKey: listKeyOf(id, collectionIds.has(id)),
        parentId: collectionIds.has(id) ? null : id,
        index,
      })
    }
  }
  const refresh = async (key: readonly string[]) => queryClient.invalidateQueries({ queryKey: key })

  const create = useMutation({
    mutationFn: async ({ node, title }: { readonly node: TreeNode; readonly title: string }) =>
      node.kind === 'collection'
        ? api.createDocument(node.id, { title })
        : api.createChild(node.id, { title }),
    onSuccess: async (created, { node }) => {
      setAsking(null)
      setExpanded(new Set([...expanded, node.id]))
      await refresh(listKeyOf(node.id, node.kind === 'collection'))
      await navigate({ to: '/documents/$documentId', params: { documentId: created.id } })
    },
  })
  const rename = useMutation({
    mutationFn: async ({ node, title }: { readonly node: TreeNode; readonly title: string }) =>
      api.renameDocument(node.id, title),
    onSuccess: async (_none, { node }) => {
      setAsking(null)
      const spot = spots.get(node.id)
      if (spot !== undefined) await refresh(spot.listKey)
      await refresh(documentKey(node.id))
    },
  })
  const move = useMutation({
    mutationFn: async ({
      id,
      spot,
      by,
    }: {
      readonly id: string
      readonly spot: Spot
      readonly by: number
    }) => api.placeDocument(id, spot.parentId, Math.max(0, spot.index + by)),
    onSuccess: async (_none, { spot }) => refresh(spot.listKey),
  })

  // Archived or trashed from the tree, with its children (FR-B-07, FR-B-09).
  const status = useMutation({
    mutationFn: async ({ id, to }: { readonly id: string; readonly to: DocumentStatus }) =>
      api.setStatus(id, to),
    onSuccess: async (_none, { id }) => {
      for (const queryKey of lifecycleKeys(id)) await queryClient.invalidateQueries({ queryKey })
    },
  })

  // A dragged document placed, among its siblings or elsewhere once confirmed (FR-B-23).
  const placeAt = useMutation({
    mutationFn: async ({
      id,
      parentId,
      index,
      collectionId,
    }: {
      readonly id: string
      readonly parentId: string | null
      readonly index: number
      readonly collectionId: string
    }) => api.placeDocument(id, parentId, index, collectionId),
    onSettled: async () => {
      setMoving(null)
      await queryClient.invalidateQueries({ queryKey: ['documents'] })
      await queryClient.invalidateQueries({ queryKey: ['children'] })
    },
  })

  // The member's own order of their collections, one tree at a time (FR-B-22).
  const order = useMutation({
    mutationFn: async (change: CollectionOrder) => api.orderCollections(change),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ['collections'] }),
  })

  const onAction = (node: TreeNode, action: TreeAction) => {
    if (action === 'add' || action === 'rename') {
      setAsking({ node, action })
      return
    }
    if (action === 'archive' || action === 'trash') {
      status.mutate({ id: node.id, to: action === 'trash' ? statuses.trashed : statuses.archived })
      return
    }
    const by = action === 'up' ? -1 : 1
    if (node.kind === 'collection') {
      const kind = collections.data?.collections.find((each) => each.id === node.id)?.kind
      const ids = (collections.data?.collections ?? [])
        .filter((each) => each.kind === kind && !each.archived)
        .map((each) => each.id)
      const place = neighbour(ids, node.id, by)
      if (place !== undefined) order.mutate({ ids: [node.id], ...place })
      return
    }
    const spot = spots.get(node.id)
    if (spot !== undefined) move.mutate({ id: node.id, spot, by })
  }

  // Where everything loaded is, for dropping a dragged row (FR-B-22, FR-B-23).
  const nodeOf = new Map([...children.values()].flat().map((node) => [node.id, node] as const))
  const collectionOfDocument = (id: string): string | undefined => {
    const spot = spots.get(id)
    if (spot === undefined) return undefined
    return spot.parentId === null ? spot.listKey[1] : collectionOfDocument(spot.parentId)
  }
  const layout: Layout = {
    collections: new Map(
      (collections.data?.collections ?? []).map((each) => [
        each.id,
        {
          title: each.name,
          canHold: collectionNode(each).may.add,
          shared: each.kind === kinds.shared,
        },
      ]),
    ),
    documents: new Map(
      [...spots].flatMap(([id, spot]) => {
        const node = nodeOf.get(id)
        const collection = collectionOfDocument(id)
        return node === undefined || collection === undefined
          ? []
          : [
              [
                id,
                {
                  title: node.title,
                  collection,
                  parent: spot.parentId,
                  index: spot.index,
                  canHold: node.may.add,
                },
              ] as const,
            ]
      }),
    ),
  }
  const kindOf = (id: string) => collections.data?.collections.find((each) => each.id === id)?.kind
  const storageOf = (id: string | undefined) =>
    collections.data?.collections.find((each) => each.id === id)?.storage
  // A collection lands only before or after another of its tree; a document where placement says.
  const canDrop = (moved: string, target: string, position: DropPosition): boolean => {
    const kind = kindOf(moved)
    if (kind !== undefined) return position !== 'on' && kindOf(target) === kind
    return placement(layout, moved, target, position) !== undefined
  }
  const onDrop = (moved: string, target: string, position: DropPosition): void => {
    if (kindOf(moved) !== undefined) {
      if (position !== 'on') order.mutate({ ids: [moved], target, position })
      return
    }
    const place = placement(layout, moved, target, position)
    if (place === undefined) return
    // Between a git collection and a database one, refused (S3b step 11).
    const refused = storageOf(collectionOfDocument(moved)) !== storageOf(place.collectionId)
    if (place.asks || refused)
      setMoving({ id: moved, title: nodeOf.get(moved)?.title ?? '', ...place, refused })
    else placeAt.mutate({ id: moved, ...place })
  }

  const tree = (kind: Collection['kind'], label: string) => (
    <SidebarTree
      label={label}
      // An archived collection is in no sidebar, only on the Archive page (FR-B-17).
      nodes={(collections.data?.collections ?? [])
        .filter((each) => each.kind === kind && !each.archived)
        .map(collectionNode)}
      childrenOf={(id) => children.get(id)}
      expanded={expanded}
      onExpandedChange={setExpanded}
      {...(current === undefined ? {} : { current })}
      onAction={onAction}
      canDrop={canDrop}
      onDrop={onDrop}
    />
  )
  const local = useLocal()
  const shared = t`Shared`
  const personal = t`Personal`
  const askedTitle = asking?.node.title ?? ''
  const pending = asking === null ? undefined : asking.action === 'add' ? create : rename
  return (
    <>
      {/* Home first, the way back from anywhere (the owner's live session of 2026-12-01). */}
      <Link
        href="/"
        className="mt-1 flex w-full items-center gap-2 rounded-control px-2 min-h-(--side-row) text-[14px] text-ink outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"
      >
        <House size={16} aria-hidden />
        <Trans>Home</Trans>
      </Link>
      <NewCollectionButton className="mt-1 flex w-full items-center gap-2 rounded-control px-2 min-h-(--side-row) text-[14px] text-ink outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent" />
      {/* Alone in the desktop app, nothing is shared with anyone: one list (FR-G-23). */}
      <h2 className="px-2 pt-3 pb-1 text-[12px] font-semibold tracking-wide text-muted uppercase">
        {local ? <Trans>Collections</Trans> : <Trans>Shared</Trans>}
      </h2>
      {tree(kinds.shared, local ? t`Collections` : shared)}
      {local ? null : (
        <h2 className="px-2 pt-3 pb-1 text-[12px] font-semibold tracking-wide text-muted uppercase">
          <Trans>Personal</Trans>
        </h2>
      )}
      {/* Alone, a personal collection only if an agent made one: no second "nothing here". */}
      {local && !(collections.data?.collections ?? []).some((each) => each.kind === kinds.personal)
        ? null
        : tree(kinds.personal, personal)}
      <ul className="mt-4 grid gap-0.5 border-t border-line pt-3 text-[14px]">
        <li>
          <Link
            href="/archive"
            className="flex items-center gap-2 rounded-control px-2 min-h-(--side-row) text-muted outline-none hover:bg-sunken hover:text-ink focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Archive size={16} aria-hidden />
            <Trans>Archive</Trans>
          </Link>
        </li>
        <li>
          <Link
            href="/trash"
            className="flex items-center gap-2 rounded-control px-2 min-h-(--side-row) text-muted outline-none hover:bg-sunken hover:text-ink focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Trash2 size={16} aria-hidden />
            <Trans>Trash</Trans>
          </Link>
        </li>
      </ul>
      <MoveConfirm
        isOpen={moving !== null}
        title={moving?.title ?? ''}
        destination={moving?.destination ?? ''}
        warns={moving?.warns ?? false}
        refused={moving?.refused ?? false}
        onCancel={() => {
          setMoving(null)
        }}
        onMove={() => {
          if (moving !== null)
            placeAt.mutate({
              id: moving.id,
              parentId: moving.parentId,
              index: moving.index,
              collectionId: moving.collectionId,
            })
        }}
      />
      <TitleDialog
        isOpen={asking !== null}
        heading={
          asking?.action === 'rename' ? t`Rename ${askedTitle}` : t`New document in ${askedTitle}`
        }
        action={asking?.action === 'rename' ? t`Rename` : t`Create document`}
        {...(asking?.action === 'rename' ? { defaultTitle: asking.node.title } : {})}
        onClose={() => {
          setAsking(null)
        }}
        onSubmit={(title) => {
          if (asking === null) return
          if (asking.action === 'add') create.mutate({ node: asking.node, title })
          else rename.mutate({ node: asking.node, title })
        }}
        {...(pending?.isError === true ? { error: pending.error } : {})}
      />
    </>
  )
}
