// The member's git credentials, added, renamed, shared and deleted (FR-G-18). A container (frontend.md §2).
import type { CredentialSharing, NewCredential } from '@homelab/contract/credentials'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { api } from '../api/client.ts'
import { useDirectory } from '../shell/access.tsx'
import { useLocal } from '../shell/capabilities.ts'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { Credentials } from '../views/credentials.tsx'
import { credentialsKey } from '../views/credentials-data.ts'

const CredentialsRoute = () => {
  const queryClient = useQueryClient()
  const credentials = useQuery({ queryKey: credentialsKey, queryFn: api.credentials })
  const search = useDirectory(false)
  const local = useLocal()
  const changed = async () => queryClient.invalidateQueries({ queryKey: credentialsKey })
  const add = useMutation({
    mutationFn: async (credential: NewCredential) => api.addCredential(credential),
    onSuccess: changed,
  })
  const rename = useMutation({
    mutationFn: async ({ id, name }: Readonly<{ id: string; name: string }>) =>
      api.renameCredential(id, name),
    onSuccess: changed,
  })
  const share = useMutation({
    mutationFn: async ({ id, sharing }: Readonly<{ id: string; sharing: CredentialSharing }>) =>
      api.shareCredential(id, sharing),
    onSuccess: changed,
  })
  const remove = useMutation({
    mutationFn: async (id: string) => api.deleteCredential(id),
    onSuccess: changed,
  })
  if (credentials.isPending) return <Loading />
  if (credentials.isError) return <ErrorNotice error={credentials.error} />
  const failed = [add, rename, share, remove].find((each) => each.isError)?.error
  return (
    <>
      <Credentials
        credentials={credentials.data.credentials}
        search={search}
        onAdd={(credential) => {
          add.mutate(credential)
        }}
        onRename={(id, name) => {
          rename.mutate({ id, name })
        }}
        {...(local
          ? {}
          : {
              onShare: (id: string, sharing: CredentialSharing) => {
                share.mutate({ id, sharing })
              },
            })}
        onDelete={(id) => {
          remove.mutate(id)
        }}
      />
      {failed == null ? null : <ErrorNotice error={failed} />}
    </>
  )
}

export const Route = createFileRoute('/credentials')({ component: CredentialsRoute })
