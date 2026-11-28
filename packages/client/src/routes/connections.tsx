// The desktop app's connections, managed on the page it opens with its bridge (FR-G-26). A container (frontend.md
// §2): anywhere else, there is no bridge and nothing to manage.
import { Trans } from '@lingui/react/macro'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../api/client.ts'
import { createFileRoute } from '@tanstack/react-router'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { Connections } from '../views/connections.tsx'
import { MoveCollection } from '../views/move-collection.tsx'
import { connectionsKey, desktopBridge } from '../views/connections-data.ts'

const ConnectionsRoute = () => {
  const bridge = desktopBridge()
  const queryClient = useQueryClient()
  const changed = async () => queryClient.invalidateQueries({ queryKey: connectionsKey })
  const connections = useQuery({
    queryKey: connectionsKey,
    queryFn: async () => (bridge === undefined ? [] : bridge.list()),
    enabled: bridge !== undefined,
  })
  const add = useMutation({
    mutationFn: async ({ name, url }: Readonly<{ name: string; url: string }>) =>
      bridge?.add(name, url),
    onSuccess: changed,
  })
  const rename = useMutation({
    mutationFn: async ({ id, name }: Readonly<{ id: string; name: string }>) =>
      bridge?.rename(id, name),
    onSuccess: changed,
  })
  const remove = useMutation({
    mutationFn: async (id: string) => bridge?.remove(id),
    onSuccess: changed,
  })
  // The port agents use (FR-G-24): changing it opens this page again at the new address.
  const port = useQuery({
    queryKey: ['desktop-port'],
    queryFn: async () => (bridge === undefined ? undefined : bridge.port()),
    enabled: bridge !== undefined,
  })
  const setPort = useMutation({ mutationFn: async (chosen: number) => bridge?.setPort(chosen) })
  // A collection of this computer moved onto a server (FR-G-27).
  const collections = useQuery({
    queryKey: ['collections'],
    queryFn: api.collections,
    enabled: bridge !== undefined,
  })
  const [server, setServer] = useState<string>()
  const targets = useQuery({
    queryKey: ['move-targets', server],
    queryFn: async () =>
      bridge === undefined || server === undefined ? undefined : bridge.targets(server),
    enabled: bridge !== undefined && server !== undefined,
    staleTime: 0,
  })
  const move = useMutation({
    mutationFn: async ({
      collectionId,
      connectionId,
      targetId,
    }: Readonly<{ collectionId: string; connectionId: string; targetId: string }>) => ({
      name: collections.data?.collections.find((each) => each.id === collectionId)?.name ?? '',
      url: (await bridge?.move(collectionId, connectionId, targetId)) ?? '',
    }),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ['collections'] }),
  })
  if (bridge === undefined)
    return (
      <p className="p-4">
        <Trans>Connections are managed in the desktop app.</Trans>
      </p>
    )
  if (connections.isPending) return <Loading />
  if (connections.isError) return <ErrorNotice error={connections.error} />
  const error = add.error ?? rename.error ?? remove.error
  return (
    <>
      <Connections
        connections={connections.data}
        onAdd={(name, url) => {
          add.mutate({ name, url })
        }}
        onRename={(id, name) => {
          rename.mutate({ id, name })
        }}
        onRemove={(id) => {
          remove.mutate(id)
        }}
        onOpen={(id) => {
          void bridge.open(id)
        }}
        {...(port.data === undefined ? {} : { port: port.data })}
        onPort={(chosen) => {
          setPort.mutate(chosen)
        }}
        {...((error ?? setPort.error) === null ? {} : { error: error ?? setPort.error })}
      />
      <div className="mx-auto max-w-3xl px-4 pb-4">
        <MoveCollection
          collections={(collections.data?.collections ?? []).filter((each) => !each.archived)}
          connections={connections.data}
          {...(targets.data === undefined ? {} : { targets: targets.data })}
          onServer={(id) => {
            setServer(id)
            void queryClient.invalidateQueries({ queryKey: ['move-targets', id] })
          }}
          onSignIn={(id) => {
            void bridge.open(id)
          }}
          onMove={(collectionId, connectionId, targetId) => {
            move.mutate({ collectionId, connectionId, targetId })
          }}
          moving={move.isPending}
          {...(move.data === undefined ? {} : { moved: move.data })}
          {...((move.error ?? targets.error ?? collections.error) === null
            ? {}
            : { error: move.error ?? targets.error ?? collections.error })}
        />
      </div>
    </>
  )
}

export const Route = createFileRoute('/connections')({ component: ConnectionsRoute })
