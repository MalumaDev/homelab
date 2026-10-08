// The sidebar: shared and personal collections as trees, their documents loaded as they are opened, and
// what the item menu asks for (FR-B-03 to FR-B-06, FR-F-06). A container: it reads and changes the
// server and hands the trees their data (frontend.md §2).
import type { Collection, CollectionOrder } from '@homelab/contract/content'
import { Trans, useLingui } from '@lingui/react/macro'
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import type { Key } from 'react-aria-components'
import { api } from '../api/client.ts'
import { SidebarTree, type TreeAction, type TreeNode } from './sidebar-tree.tsx'
import { TitleDialog } from './title-dialog.tsx'
import {
  collectionNode,
  documentKey,
  documentNode,
  kinds,
  listKeyOf,
  neighbour,
} from './tree-data.ts'

// Where a document sits, for moving it up or down among its siblings.
interface Spot {
  readonly listKey: readonly string[]
  readonly parentId: string | null
  readonly index: number
}

type Asking = { readonly node: TreeNode; readonly action: 'add' | 'rename' } | null

export const Sidebar = ({ current }: { readonly current?: string }) => {
  const { t } = useLingui()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [expanded, setExpanded] = useState<ReadonlySet<Key>>(new Set())
  const [asking, setAsking] = useState<Asking>(null)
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
    const by = action === 'up' ? -1 : 1
    if (node.kind === 'collection') {
      const kind = collections.data?.collections.find((each) => each.id === node.id)?.kind
      const ids = (collections.data?.collections ?? [])
        .filter((each) => each.kind === kind)
        .map((each) => each.id)
      const place = neighbour(ids, node.id, by)
      if (place !== undefined) order.mutate({ ids: [node.id], ...place })
      return
    }
    const spot = spots.get(node.id)
    if (spot !== undefined) move.mutate({ id: node.id, spot, by })
  }

  const tree = (kind: Collection['kind'], label: string) => (
    <SidebarTree
      label={label}
      nodes={(collections.data?.collections ?? [])
        .filter((each) => each.kind === kind)
        .map(collectionNode)}
      childrenOf={(id) => children.get(id)}
      expanded={expanded}
      onExpandedChange={setExpanded}
      {...(current === undefined ? {} : { current })}
      onAction={onAction}
      onReorder={(moved, target, position) => {
        order.mutate({ ids: moved, target, position })
      }}
    />
  )
  const shared = t`Shared`
  const personal = t`Personal`
  const askedTitle = asking?.node.title ?? ''
  const pending = asking === null ? undefined : asking.action === 'add' ? create : rename
  return (
    <>
      <h2 className="px-2 pt-3 pb-1 text-[12px] font-semibold tracking-wide text-muted uppercase">
        <Trans>Shared</Trans>
      </h2>
      {tree(kinds.shared, shared)}
      <h2 className="px-2 pt-3 pb-1 text-[12px] font-semibold tracking-wide text-muted uppercase">
        <Trans>Personal</Trans>
      </h2>
      {tree(kinds.personal, personal)}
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
