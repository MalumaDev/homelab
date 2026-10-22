// The administration's requests (FR-B-21): personal collections their owners ask to make shared, approved or
// declined with a reason. A container (frontend.md §2).
import { Trans } from '@lingui/react/macro'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { api } from '../api/client.ts'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { sharingRequestsKey } from '../views/sharing-data.ts'
import { SharingRequestsPanel } from '../views/sharing-requests.tsx'

const key = sharingRequestsKey

const RequestsRoute = () => {
  const queryClient = useQueryClient()
  const requests = useQuery({ queryKey: key, queryFn: api.sharingRequests })
  const answered = async () => queryClient.invalidateQueries({ queryKey: key })
  const approve = useMutation({ mutationFn: api.approveSharing, onSuccess: answered })
  const decline = useMutation({
    mutationFn: async ({ id, reason }: { readonly id: string; readonly reason: string | null }) =>
      api.declineSharing(id, reason),
    onSuccess: answered,
  })
  return (
    <div className="grid max-w-5xl gap-5">
      <h1 className="mb-0">
        <Trans>Administration</Trans>
      </h1>
      {requests.isPending ? <Loading /> : null}
      {requests.isError ? <ErrorNotice error={requests.error} /> : null}
      {requests.data === undefined ? null : (
        <SharingRequestsPanel
          requests={requests.data.requests}
          onApprove={(id) => {
            approve.mutate(id)
          }}
          onDecline={(id, reason) => {
            decline.mutate({ id, reason })
          }}
        />
      )}
      {approve.isError ? <ErrorNotice error={approve.error} /> : null}
      {decline.isError ? <ErrorNotice error={decline.error} /> : null}
    </div>
  )
}

export const Route = createFileRoute('/admin/requests')({ component: RequestsRoute })
