// The archived documents a member may read (FR-B-07). A container (frontend.md §2).
import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { api } from '../api/client.ts'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { statuses } from '../shell/tree-data.ts'
import { StatusList } from '../views/lifecycle.tsx'

const ArchiveRoute = () => {
  const listed = useQuery({
    queryKey: ['status-list', statuses.archived],
    queryFn: async () => api.statusList(statuses.archived),
  })
  if (listed.isPending) return <Loading />
  if (listed.isError) return <ErrorNotice error={listed.error} />
  return <StatusList status={statuses.archived} documents={listed.data.documents} />
}

export const Route = createFileRoute('/archive')({ component: ArchiveRoute })
