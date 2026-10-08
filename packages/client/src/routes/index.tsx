// Home: invitations waiting for an answer, the member's collections and a new one (FR-A-19, FR-B-01,
// FR-B-16). A container: it reads the server
// and hands views their data (frontend.md §2).
import { Trans } from '@lingui/react/macro'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { api } from '../api/client.ts'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { useDirectory } from '../shell/access.tsx'
import { Collections } from '../views/collections.tsx'
import { Invitations } from '../views/invitations.tsx'
import { NewCollection } from '../views/new-collection.tsx'

const Home = () => {
  const queryClient = useQueryClient()
  const me = useQuery({ queryKey: ['me'], queryFn: api.me })
  const collections = useQuery({ queryKey: ['collections'], queryFn: api.collections })
  const invitations = useQuery({ queryKey: ['invitations'], queryFn: api.invitations })
  const answer = useMutation({
    mutationFn: async ({ id, accept }: { readonly id: string; readonly accept: boolean }) =>
      api.answerInvitation(id, accept),
    onSuccess: async () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['invitations'] }),
        queryClient.invalidateQueries({ queryKey: ['collections'] }),
      ]),
  })
  const search = useDirectory(true)
  const create = useMutation({
    mutationFn: api.createCollection,
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ['collections'] }),
  })
  return (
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
      <h1>
        <Trans>Your collections</Trans>
      </h1>
      {collections.isPending ? <Loading /> : null}
      {collections.isError ? <ErrorNotice error={collections.error} /> : null}
      {collections.data === undefined ? null : (
        <Collections collections={collections.data.collections} />
      )}
      <h2>
        <Trans>New collection</Trans>
      </h2>
      <NewCollection
        isAdmin={me.data?.isAdmin === true}
        search={search}
        onCreate={(collection) => {
          create.mutate(collection)
        }}
        {...(create.isError ? { error: create.error } : {})}
      />
    </>
  )
}

export const Route = createFileRoute('/')({ component: Home })
