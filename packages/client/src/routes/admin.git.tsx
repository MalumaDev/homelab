// The administration's Git page: the shared collections' bindings and the trusted SSH hosts (FR-G-05, FR-G-12,
// FR-G-17). A container (frontend.md §2).
import type { HostScan } from '@homelab/contract/ssh-hosts'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { api } from '../api/client.ts'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { AdminGit } from '../views/admin-git.tsx'
import { bindingsKey, sshHostsKey } from '../views/binding-data.ts'

const GitRoute = () => {
  const queryClient = useQueryClient()
  const bindings = useQuery({ queryKey: bindingsKey, queryFn: api.bindings })
  const hosts = useQuery({ queryKey: sshHostsKey, queryFn: api.sshHosts })
  const [scanned, setScanned] = useState<HostScan>()
  const scan = useMutation({
    mutationFn: async ({ host, port }: Readonly<{ host: string; port: number }>) =>
      api.scanHost(host, port),
    onSuccess: (found) => {
      setScanned(found)
    },
  })
  const hostsChanged = async () => queryClient.invalidateQueries({ queryKey: sshHostsKey })
  const approve = useMutation({
    mutationFn: async (found: HostScan) =>
      api.approveHost(
        found.host,
        found.port,
        found.keys.map((key) => key.fingerprint),
      ),
    onSuccess: async () => {
      setScanned(undefined)
      await hostsChanged()
    },
  })
  const remove = useMutation({ mutationFn: api.removeHost, onSuccess: hostsChanged })
  if (bindings.isPending || hosts.isPending) return <Loading />
  if (bindings.isError) return <ErrorNotice error={bindings.error} />
  if (hosts.isError) return <ErrorNotice error={hosts.error} />
  return (
    <AdminGit
      bindings={bindings.data.bindings}
      hosts={hosts.data.hosts}
      now={new Date(bindings.dataUpdatedAt)}
      scanned={scanned}
      error={scan.error ?? approve.error ?? remove.error ?? undefined}
      onScan={(host, port) => {
        scan.mutate({ host, port })
      }}
      onApprove={(found) => {
        approve.mutate(found)
      }}
      onReject={() => {
        setScanned(undefined)
      }}
      onRemoveHost={(id) => {
        remove.mutate(id)
      }}
    />
  )
}

export const Route = createFileRoute('/admin/git')({ component: GitRoute })
