// The administration's personal collections, emergency access to one, and one given away, archived or restored
// (FR-A-20, FR-A-18, FR-B-17). A container
// (frontend.md §2).
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { api } from '../api/client.ts'
import { useEmergency } from '../shell/emergency.tsx'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { adminMembersKey } from '../views/admin-members-data.ts'
import { AdminPersonal, EmergencyLinks } from '../views/admin-personal.tsx'
import { emergencySharesKey, personalCollectionsKey } from '../views/admin-personal-data.ts'

const Links = ({ collectionId }: { readonly collectionId: string }) => {
  const queryClient = useQueryClient()
  const links = useQuery({
    queryKey: emergencySharesKey(collectionId),
    queryFn: async () => api.emergencyShares(collectionId),
  })
  if (links.isError) return <ErrorNotice error={links.error} />
  if (links.data === undefined) return <Loading />
  return (
    <EmergencyLinks
      links={links.data.shares}
      onRevoke={(shareId) => {
        void api
          .revokeEmergencyShare(collectionId, shareId)
          .then(async () =>
            queryClient.invalidateQueries({ queryKey: emergencySharesKey(collectionId) }),
          )
      }}
    />
  )
}

const PersonalRoute = () => {
  const queryClient = useQueryClient()
  const { listed, now, end } = useEmergency(true)
  const [error, setError] = useState<unknown>()
  const members = useQuery({ queryKey: adminMembersKey, queryFn: api.adminMembers })
  const me = useQuery({ queryKey: ['me'], queryFn: api.me })
  // Given away, archived or restored: the list and every member's collections read again (FR-B-17).
  const changed = (done: Promise<unknown>) => {
    setError(undefined)
    done.then(async () => queryClient.invalidateQueries()).catch(setError)
  }
  return (
    <div className="grid max-w-5xl gap-5">
      {listed.isPending ? <Loading /> : null}
      {listed.isError ? <ErrorNotice error={listed.error} /> : null}
      {error === undefined ? null : <ErrorNotice error={error} />}
      {listed.data === undefined ? null : (
        <AdminPersonal
          collections={listed.data.collections}
          minutes={listed.data.minutes}
          now={now}
          onStart={(collection, reason) => {
            setError(undefined)
            api
              .startEmergency(collection.id, reason)
              .then(async () => {
                await queryClient.invalidateQueries({ queryKey: personalCollectionsKey })
                await queryClient.invalidateQueries({ queryKey: ['collections'] })
              })
              .catch(setError)
          }}
          onEnd={end}
          members={(members.data?.members ?? []).filter((each) => each.id !== me.data?.id)}
          onGive={(collection, to, reason) => {
            changed(api.giveCollection(collection.id, to, reason))
          }}
          onArchive={(collection, archived, reason) => {
            changed(api.archiveCollection(collection.id, archived, reason))
          }}
          links={Object.fromEntries(
            listed.data.collections.map((each) => [
              each.id,
              <Links key={each.id} collectionId={each.id} />,
            ]),
          )}
        />
      )}
    </div>
  )
}

export const Route = createFileRoute('/admin/personal')({ component: PersonalRoute })
