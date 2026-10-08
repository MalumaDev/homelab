// The public links a member may see, and revoking them (FR-A-18). A container (frontend.md §2).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { api } from '../api/client.ts'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { LinksPage } from '../views/sharing.tsx'

const LinksRoute = () => {
  const queryClient = useQueryClient()
  const links = useQuery({ queryKey: ['shares'], queryFn: api.shares })
  const revoke = useMutation({
    mutationFn: async (id: string) => api.revokeShare(id),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ['shares'] }),
  })
  if (links.isPending) return <Loading />
  if (links.isError) return <ErrorNotice error={links.error} />
  return (
    <>
      <LinksPage
        links={links.data.shares}
        onRevoke={(id) => {
          revoke.mutate(id)
        }}
      />
      {revoke.isError ? <ErrorNotice error={revoke.error} /> : null}
    </>
  )
}

export const Route = createFileRoute('/links')({ component: LinksRoute })
