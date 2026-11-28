// Home (FR-E-12 to FR-E-14, FR-A-19): the greeting, invitations waiting for an answer, the member's pinned, recent
// and created documents; a member with nothing yet is offered a new collection. A container: it reads the server
// and hands views their data (frontend.md §2).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { api } from '../api/client.ts'
import { ErrorNotice } from '../ui/feedback.tsx'
import { primary } from '../ui/styles.ts'
import { useTeam } from '../shell/capabilities.ts'
import { NewCollectionButton } from '../shell/new-collection-dialog.tsx'
import { HomePage } from '../views/home.tsx'
import { Invitations } from '../views/invitations.tsx'

const Home = () => {
  const queryClient = useQueryClient()
  const me = useQuery({ queryKey: ['me'], queryFn: api.me })
  const collections = useQuery({ queryKey: ['collections'], queryFn: api.collections })
  const home = useQuery({ queryKey: ['home'], queryFn: api.home })
  // Invitations only where there is a team (FR-G-23).
  const invitations = useQuery({
    queryKey: ['invitations'],
    queryFn: api.invitations,
    enabled: useTeam(),
  })
  // The device's time when the home was opened.
  const [now] = useState(() => new Date())
  const answer = useMutation({
    mutationFn: async ({ id, accept }: { readonly id: string; readonly accept: boolean }) =>
      api.answerInvitation(id, accept),
    onSuccess: async () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['invitations'] }),
        queryClient.invalidateQueries({ queryKey: ['collections'] }),
      ]),
  })
  const pin = useMutation({
    mutationFn: async ({ id, pinned }: { readonly id: string; readonly pinned: boolean }) =>
      api.pin(id, pinned),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ['home'] }),
  })
  const first =
    collections.data?.collections.length === 0 &&
    home.data?.created.length === 0 &&
    home.data.recent.length === 0
  return (
    <HomePage
      name={me.data?.name.split(/\s+/)[0] ?? ''}
      now={now}
      home={home.data}
      first={first}
      onPin={(id, pinned) => {
        pin.mutate({ id, pinned })
      }}
      newCollection={
        <NewCollectionButton className={`inline-flex items-center gap-1.5 ${primary}`} />
      }
      invitations={
        <>
          {invitations.data === undefined ? null : (
            <Invitations
              invitations={invitations.data.invitations}
              onAnswer={(id, accept) => {
                answer.mutate({ id, accept })
              }}
            />
          )}
          {answer.isError ? <ErrorNotice error={answer.error} /> : null}
          {home.isError ? <ErrorNotice error={home.error} /> : null}
          {pin.isError ? <ErrorNotice error={pin.error} /> : null}
        </>
      }
    />
  )
}

export const Route = createFileRoute('/')({ component: Home })
