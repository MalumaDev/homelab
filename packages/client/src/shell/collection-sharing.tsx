// A personal collection's owner asks to make it shared, or makes it so at once with the approval off (FR-B-21):
// the request read and sent, the collection read again once shared. A container (frontend.md §2).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client.ts'
import { ErrorNotice } from '../ui/feedback.tsx'
import { ShareRequestPanel } from '../views/sharing-requests.tsx'
import { sharingRequestKey } from '../views/sharing-data.ts'
import { useTeam } from './capabilities.ts'
import { settingsKey } from './icon-choice.ts'

export const CollectionSharing = ({ collectionId }: { readonly collectionId: string }) => {
  const queryClient = useQueryClient()
  const key = sharingRequestKey(collectionId)
  // A personal collection made shared only where there is a team (FR-G-23).
  const request = useQuery({
    queryKey: key,
    queryFn: async () => api.sharingRequest(collectionId),
    enabled: useTeam(),
  })
  const settings = useQuery({ queryKey: settingsKey, queryFn: api.settings })
  const ask = useMutation({
    mutationFn: async () => api.askSharing(collectionId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: key })
      await queryClient.invalidateQueries({ queryKey: ['collections'] })
    },
  })
  if (request.data === undefined) return null
  return (
    <>
      <ShareRequestPanel
        request={request.data}
        approval={settings.data?.sharingApproval ?? true}
        onAsk={() => {
          ask.mutate()
        }}
      />
      {ask.isError ? <ErrorNotice error={ask.error} /> : null}
    </>
  )
}
