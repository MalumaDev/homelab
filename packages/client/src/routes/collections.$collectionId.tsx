// A collection: its documents, who has access, and a new document (FR-A-07, FR-A-19, FR-B-04). A
// container (frontend.md §2).
import { Trans } from '@lingui/react/macro'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { api } from '../api/client.ts'
import { CollectionAccess } from '../shell/access.tsx'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { Documents, NewDocument } from '../views/documents.tsx'

const CollectionPage = () => {
  const { collectionId } = Route.useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const collections = useQuery({ queryKey: ['collections'], queryFn: api.collections })
  const documents = useQuery({
    queryKey: ['documents', collectionId],
    queryFn: async () => api.documents(collectionId),
  })
  const create = useMutation({
    mutationFn: async (title: string) => api.createDocument(collectionId, { title }),
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({ queryKey: ['documents', collectionId] })
      await navigate({ to: '/documents/$documentId', params: { documentId: created.id } })
    },
  })
  const collection = collections.data?.collections.find((each) => each.id === collectionId)
  const name = collection?.name ?? ''
  return (
    <>
      {documents.isPending ? <Loading /> : null}
      {documents.isError ? <ErrorNotice error={documents.error} /> : null}
      {documents.data === undefined ? null : (
        <Documents
          name={name}
          {...(collection === undefined ? {} : { yourRole: collection.role })}
          documents={documents.data.documents}
        />
      )}
      {collection === undefined ? null : <CollectionAccess collection={collection} />}
      {/* Only who may write here is offered to (FR-A-13). */}
      {collection === undefined || collection.role === 'reader' ? null : (
        <>
          <h2>
            <Trans>New document</Trans>
          </h2>
          <NewDocument
            onCreate={({ title }) => {
              create.mutate(title)
            }}
            {...(create.isError ? { error: create.error } : {})}
          />
        </>
      )}
    </>
  )
}

export const Route = createFileRoute('/collections/$collectionId')({ component: CollectionPage })
