// The desktop app's connections, managed on the page it opens with its bridge (FR-G-26). A container (frontend.md
// §2): anywhere else, there is no bridge and nothing to manage.
import { Trans } from '@lingui/react/macro'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { Connections } from '../views/connections.tsx'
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
      {...(error === null ? {} : { error })}
    />
  )
}

export const Route = createFileRoute('/connections')({ component: ConnectionsRoute })
