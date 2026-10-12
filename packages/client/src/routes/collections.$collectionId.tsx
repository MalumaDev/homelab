// A collection: its documents, who has access, a new document, and its templates (FR-A-07, FR-A-19, FR-B-04,
// FR-B-11). A
// container (frontend.md §2).
import type { NewDocument as NewDocumentChoice } from '@homelab/contract/content'
import { Trans } from '@lingui/react/macro'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { api } from '../api/client.ts'
import { CollectionAccess } from '../shell/access.tsx'
import { settingsKey, useEmojiOn, useIconChoice } from '../shell/icon-choice.ts'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { ArchiveActions } from '../views/archive.tsx'
import { Documents, NewDocument } from '../views/documents.tsx'
import { Templates } from '../views/templates.tsx'

const CollectionPage = () => {
  const { collectionId } = Route.useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const collections = useQuery({ queryKey: ['collections'], queryFn: api.collections })
  const documents = useQuery({
    queryKey: ['documents', collectionId],
    queryFn: async () => api.documents(collectionId),
  })
  const templates = useQuery({
    queryKey: ['templates', collectionId],
    queryFn: async () => api.templates(collectionId),
  })
  const create = useMutation({
    mutationFn: async (chosen: NewDocumentChoice) => api.createDocument(collectionId, chosen),
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({ queryKey: ['documents', collectionId] })
      await navigate({ to: '/documents/$documentId', params: { documentId: created.id } })
    },
  })
  // A template made opens in the editor, to be written (FR-B-11).
  const newTemplate = useMutation({
    mutationFn: async (title: string) => api.createTemplate(collectionId, title),
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({ queryKey: ['templates', collectionId] })
      await navigate({ to: '/documents/$documentId', params: { documentId: created.id } })
    },
  })
  const emoji = useEmojiOn()
  const settings = useQuery({ queryKey: settingsKey, queryFn: api.settings })
  const importing = useMutation({
    mutationFn: async (archive: File) => api.importArchive(collectionId, archive),
    onSuccess: async () => queryClient.invalidateQueries(),
  })
  const icon = useIconChoice(async (chosen) => api.setCollectionIcon(collectionId, chosen))
  const collection = collections.data?.collections.find((each) => each.id === collectionId)
  // A collection's administrators, or a personal collection's owner, change its icon (FR-B-20).
  const administers = collection?.role === 'admin' || collection?.role === 'owner'
  const name = collection?.name ?? ''
  return (
    <>
      {documents.isPending ? <Loading /> : null}
      {documents.isError ? <ErrorNotice error={documents.error} /> : null}
      {documents.data === undefined ? null : (
        <Documents
          name={name}
          {...(collection === undefined
            ? {}
            : { yourRole: collection.role, icon: collection.icon })}
          {...(administers
            ? {
                emoji,
                onIcon: (chosen) => {
                  icon.mutate(chosen)
                },
              }
            : {})}
          documents={documents.data.documents}
        />
      )}
      {icon.isError ? <ErrorNotice error={icon.error} /> : null}
      {collection === undefined ? null : (
        <ArchiveActions
          exportAddress={api.exportAddress(collectionId)}
          canImport={collection.role !== 'reader'}
          importLimit={settings.data?.importLimit ?? Number.POSITIVE_INFINITY}
          importing={importing.isPending}
          onImport={(archive) => {
            importing.mutate(archive)
          }}
          {...(importing.data === undefined ? {} : { result: importing.data })}
          {...(importing.isError ? { error: importing.error } : {})}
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
            onCreate={(chosen) => {
              create.mutate(chosen)
            }}
            templates={templates.data?.templates ?? []}
            {...(create.isError ? { error: create.error } : {})}
          />
        </>
      )}
      {templates.data === undefined || collection === undefined ? null : (
        <Templates
          templates={templates.data.templates}
          {...(collection.role === 'reader'
            ? {}
            : {
                onCreate: (title: string) => {
                  newTemplate.mutate(title)
                },
              })}
          {...(newTemplate.isError ? { error: newTemplate.error } : {})}
        />
      )}
    </>
  )
}

export const Route = createFileRoute('/collections/$collectionId')({ component: CollectionPage })
