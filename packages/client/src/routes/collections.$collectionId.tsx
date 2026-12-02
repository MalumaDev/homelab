// A collection: its documents, who has access, a new document, and its templates (FR-A-07, FR-A-19, FR-B-04,
// FR-B-11). A
// container (frontend.md §2).
import type {
  CollectionDescription as CollectionDescriptionValue,
  NewDocument as NewDocumentChoice,
} from '@homelab/contract/content'
import { useLingui } from '@lingui/react/macro'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { api } from '../api/client.ts'
import { CollectionSharing } from '../shell/collection-sharing.tsx'
import { CollectionAccess } from '../shell/access.tsx'
import { settingsKey, useEmojiOn, useIconChoice } from '../shell/icon-choice.ts'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { ArchiveActions } from '../views/archive.tsx'
import { ArchivedCollectionNotice } from '../views/lifecycle.tsx'
import { collectionTarget } from '../views/binding-data.ts'
import { DocumentList, Documents, NewDocument } from '../views/documents.tsx'
import { listKeyOf } from '../shell/tree-data.ts'
import { GitBindingMark } from '../shell/git-binding-mark.tsx'
import { Templates } from '../views/templates.tsx'
import { TitleDialog } from '../shell/title-dialog.tsx'
import { CollectionDescription } from '../views/collection-description.tsx'

// A document's children, read as the sidebar reads them (same cache), each holding its own: the whole tree.
const Branch = ({ id }: { readonly id: string }) => {
  const children = useQuery({
    queryKey: listKeyOf(id, false),
    queryFn: async () => api.children(id),
  })
  if (children.data === undefined) return null
  return <DocumentList documents={children.data.documents} branchOf={branchOf} />
}
// ponytail: every level read at once, one request a document with children; lazy levels if trees grow large.
const branchOf = (id: string) => <Branch id={id} />

const CollectionPage = () => {
  const { t } = useLingui()
  const { collectionId } = Route.useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const collections = useQuery({ queryKey: ['collections'], queryFn: api.collections })
  const me = useQuery({ queryKey: ['me'], queryFn: api.me })
  const documents = useQuery({
    queryKey: ['documents', collectionId],
    queryFn: async () => api.documents(collectionId),
  })
  const description = useQuery({
    queryKey: ['description', collectionId],
    queryFn: async () => api.collectionDescription(collectionId),
  })
  const describe = useMutation({
    mutationFn: async (content: Readonly<CollectionDescriptionValue['content']>) =>
      api.setCollectionDescription(collectionId, content),
    onSuccess: async () =>
      queryClient.invalidateQueries({ queryKey: ['description', collectionId] }),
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
  const [renaming, setRenaming] = useState(false)
  // Renamed, every list that names it is read again: the sidebar, the administration's.
  const rename = useMutation({
    mutationFn: async (chosen: string) => api.renameCollection(collectionId, chosen),
    onSuccess: async () => {
      setRenaming(false)
      await queryClient.invalidateQueries()
    },
  })
  const icon = useIconChoice(async (chosen) => api.setCollectionIcon(collectionId, chosen))
  const collection = collections.data?.collections.find((each) => each.id === collectionId)
  // A collection's administrators, or a personal collection's owner, change its icon (FR-B-20).
  const administers = collection?.role === 'admin' || collection?.role === 'owner'
  const name = collection?.name ?? ''
  return (
    <>
      {documents.isPending || description.isPending ? <Loading /> : null}
      {documents.isError ? <ErrorNotice error={documents.error} /> : null}
      {describe.isError ? <ErrorNotice error={describe.error} /> : null}
      {collection?.archived === true ? (
        <ArchivedCollectionNotice movedTo={collection.movedTo} />
      ) : null}
      {/* Drawn once the description is known too: arriving later, it pushed down what is below, and a press
          begun on the import button ended elsewhere (task-106). */}
      {documents.data === undefined || description.isPending ? null : (
        <Documents
          name={name}
          {...(collection === undefined
            ? {}
            : {
                yourRole: collection.role,
                icon: collection.icon,
                storage: collection.storage,
                gitMark: (
                  <GitBindingMark
                    target={collectionTarget(collectionId)}
                    name={collection.name}
                    mayBind={
                      collection.kind === 'personal'
                        ? collection.role === 'owner'
                        : me.data?.isAdmin === true
                    }
                  />
                ),
              })}
          {...(administers
            ? {
                emoji,
                onIcon: (chosen) => {
                  icon.mutate(chosen)
                },
                onRename: () => {
                  rename.reset()
                  setRenaming(true)
                },
              }
            : {})}
          documents={documents.data.documents}
          branchOf={branchOf}
          {...(collection === undefined || collection.role === 'reader'
            ? {}
            : {
                // Only who may write here is offered to (FR-A-13).
                newDocument: (
                  <NewDocument
                    onCreate={(chosen) => {
                      create.mutate(chosen)
                    }}
                    templates={templates.data?.templates ?? []}
                    {...(create.isError ? { error: create.error } : {})}
                  />
                ),
              })}
          {...(collection === undefined
            ? {}
            : {
                actions: (
                  <>
                    <CollectionAccess collection={collection} />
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
                  </>
                ),
              })}
          {...(description.data === undefined
            ? {}
            : {
                description: (
                  <CollectionDescription
                    content={description.data.content}
                    {...(administers
                      ? {
                          onSave: (content) => {
                            describe.mutate(content)
                          },
                        }
                      : {})}
                  />
                ),
              })}
        />
      )}
      {icon.isError ? <ErrorNotice error={icon.error} /> : null}
      <TitleDialog
        isOpen={renaming}
        heading={t`Rename ${name}`}
        action={t`Rename`}
        defaultTitle={name}
        onClose={() => {
          setRenaming(false)
        }}
        onSubmit={(chosen) => {
          rename.mutate(chosen)
        }}
        {...(rename.isError ? { error: rename.error } : {})}
      />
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
      {/* Its owner alone asks to make a personal collection shared (FR-B-21): last, a choice made once. */}
      {collection?.kind === 'personal' && collection.role === 'owner' ? (
        <div className="mt-10">
          <CollectionSharing collectionId={collectionId} />
        </div>
      ) : null}
    </>
  )
}

export const Route = createFileRoute('/collections/$collectionId')({ component: CollectionPage })
