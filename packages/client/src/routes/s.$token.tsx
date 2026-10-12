// What a share link shows, to anyone, without a session (FR-A-16, FR-A-17). A container (frontend.md §2).
import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { ApiError } from '../api/api.ts'
import { api } from '../api/client.ts'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { shareDrawing } from '../views/address.ts'
import { DrawnDocument } from '../views/drawn-document.tsx'
import { PublicDocument, ShareGone } from '../views/sharing.tsx'
import { shareGone } from '../views/sharing-data.ts'

const SharedRoute = () => {
  const { token } = Route.useParams()
  const shared = useQuery({
    queryKey: ['public-share', token],
    queryFn: async () => api.publicShare(token),
  })
  if (shared.isPending) return <Loading />
  if (shared.isError)
    return shared.error instanceof ApiError && shared.error.code === shareGone ? (
      <ShareGone />
    ) : (
      <ErrorNotice error={shared.error} />
    )
  return (
    <PublicDocument title={shared.data.title} empty={shared.data.body.trim() === ''}>
      <DrawnDocument content={shared.data.content} drawing={shareDrawing(token)} />
    </PublicDocument>
  )
}

export const Route = createFileRoute('/s/$token')({ component: SharedRoute })
