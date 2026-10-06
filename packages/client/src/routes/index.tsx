// Home: the member's collections and a new one (FR-B-01, FR-B-16). A container: it reads the server
// and hands views their data (frontend.md §2).
import { Trans } from '@lingui/react/macro'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { api } from '../api/client.ts'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { Collections } from '../views/collections.tsx'
import { NewCollection } from '../views/new-collection.tsx'

const Home = () => {
  const queryClient = useQueryClient()
  const me = useQuery({ queryKey: ['me'], queryFn: api.me })
  const collections = useQuery({ queryKey: ['collections'], queryFn: api.collections })
  const create = useMutation({
    mutationFn: api.createCollection,
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ['collections'] }),
  })
  return (
    <>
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
        onCreate={(collection) => {
          create.mutate(collection)
        }}
        {...(create.isError ? { error: create.error } : {})}
      />
    </>
  )
}

export const Route = createFileRoute('/')({ component: Home })
