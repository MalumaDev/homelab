// A document, read (FR-B-04; the editor arrives with S3). A container (frontend.md §2).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { fullProfile, gitProfile } from '@homelab/editor-schema/profiles'
import { Trans } from '@lingui/react/macro'
import { useState } from 'react'
import { ApiError } from '../api/api.ts'
import { api } from '../api/client.ts'
import {
  DocumentActions,
  DocumentLockNotice,
  DocumentStatusNotice,
  DocumentTagsBar,
} from '../shell/document-actions.tsx'
import { DocumentEditorContainer } from '../shell/document-editor.tsx'
import { PersonCards } from '../shell/person-cards.tsx'
import { GitBindingMark } from '../shell/git-binding-mark.tsx'
import { useEmojiOn, useIconChoice } from '../shell/icon-choice.ts'
import { around, listKeyOf } from '../shell/tree-data.ts'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { AccessScreen } from '../views/access-screen.tsx'
import { bindingKeyOf, documentTarget } from '../views/binding-data.ts'
import { Byline } from '../views/byline.tsx'
import { DocumentPage } from '../views/documents.tsx'
import { PreviousNext } from '../views/outline.tsx'
import { TemplateNotice } from '../views/templates.tsx'

const DocumentRoute = () => {
  const { documentId } = Route.useParams()
  const collections = useQuery({ queryKey: ['collections'], queryFn: api.collections })
  const document = useQuery({
    queryKey: ['document', documentId],
    queryFn: async () => api.document(documentId),
    // Another's lock read again until it ends, by itself or early (FR-C-16).
    refetchInterval: (query) =>
      query.state.data?.lock != null && !query.state.data.lock.mine ? 15_000 : false,
  })
  // The editor connected again once the member may edit again, a lock ended (FR-C-16); not when they may no longer,
  // so that it says what they typed was not saved (FR-C-12).
  const editable = document.data?.editable
  const [seen, setSeen] = useState({ editable, opened: 0 })
  if (seen.editable !== editable)
    setSeen({
      editable,
      opened: editable === true && seen.editable === false ? seen.opened + 1 : seen.opened,
    })
  // Its siblings, in the editors' order, from the list the tree reads too (FR-F-07).
  const parentId = document.data?.ancestors.at(-1)?.id
  const listId = parentId ?? document.data?.collectionId ?? ''
  const siblings = useQuery({
    queryKey: listKeyOf(listId, parentId === undefined),
    queryFn: async () => (parentId === undefined ? api.documents(listId) : api.children(listId)),
    enabled: document.data !== undefined,
  })
  const emoji = useEmojiOn()
  const me = useQuery({ queryKey: ['me'], queryFn: api.me })
  const icon = useIconChoice(async (chosen) => api.setDocumentIcon(documentId, chosen))
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  // Deleted at once; back to its collection, where it is gone from the templates.
  const removeTemplate = useMutation({
    mutationFn: async () => api.deleteTemplate(documentId),
    onSuccess: async () => {
      const collectionId = document.data?.collectionId ?? ''
      await queryClient.invalidateQueries({ queryKey: ['templates', collectionId] })
      await navigate({ to: '/collections/$collectionId', params: { collectionId } })
    },
  })
  const cover = useMutation({
    mutationFn: async (attachmentId: string | null) => api.setCover(documentId, attachmentId),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ['document', documentId] }),
  })
  // Asked for access to what the member may not read, or what does not exist: answered alike (FR-A-14).
  const ask = useMutation({
    mutationFn: async (note: string) => api.askAccess(documentId, note),
  })
  // A database collection's subtree, bound to a repository from its document (FR-G-01): not a template, nor a
  // document whose file is already in one; connected from the actions' menu by whoever may bind it.
  const collectionOf = collections.data?.collections.find(
    (each) => each.id === document.data?.collectionId,
  )
  const bindable =
    collectionOf !== undefined &&
    collectionOf.storage !== 'git' &&
    document.data?.git === false &&
    !document.data.template
  const mayBind =
    collectionOf?.kind === 'personal' ? collectionOf.role === 'owner' : me.data?.isAdmin === true
  const binding = useQuery({
    queryKey: bindingKeyOf(documentId),
    queryFn: async () => api.binding(documentTarget(documentId)),
    retry: false,
    enabled: bindable,
  })
  const [connecting, setConnecting] = useState(false)
  // The newest version, for who changed the document last (the history's list, read again with it).
  const versions = useQuery({
    queryKey: ['versions', documentId],
    queryFn: async () => api.versions(documentId),
  })
  if (document.isPending) return <Loading />
  if (document.isError)
    return document.error instanceof ApiError && document.error.status === 404 ? (
      <>
        <AccessScreen
          asked={ask.isSuccess}
          onAsk={(note) => {
            ask.mutate(note)
          }}
        />
        {ask.isError ? <ErrorNotice error={ask.error} /> : null}
      </>
    ) : (
      <ErrorNotice error={document.error} />
    )
  const collection = collections.data?.collections.find(
    (each) => each.id === document.data.collectionId,
  )
  const collectionName = collection?.name
  return (
    <>
      <div className="print:hidden">
        <DocumentStatusNotice document={document.data} />
        <DocumentLockNotice document={document.data} />
      </div>
      {document.data.template ? (
        <TemplateNotice
          title={document.data.title}
          {...(document.data.editable
            ? {
                onDelete: () => {
                  removeTemplate.mutate()
                },
              }
            : {})}
        />
      ) : null}
      {removeTemplate.isError ? <ErrorNotice error={removeTemplate.error} /> : null}
      <DocumentPage
        document={document.data}
        byline={
          <Byline
            {...(versions.data?.versions[0] === undefined
              ? {}
              : { last: versions.data.versions[0] })}
            git={document.data.git}
            // As of the versions read last: "5 minutes ago" said from then.
            now={new Date(versions.dataUpdatedAt)}
          />
        }
        actions={
          <DocumentActions
            document={document.data}
            {...(bindable && mayBind && binding.isError
              ? {
                  onConnect: () => {
                    setConnecting(true)
                  },
                }
              : {})}
          />
        }
        {...(collectionName === undefined ? {} : { collectionName })}
        {...(me.data === undefined || collections.isPending
          ? {}
          : {
              body: (
                <PersonCards collectionId={document.data.collectionId}>
                  <DocumentEditorContainer
                    key={`${documentId}:${String(seen.opened)}`}
                    documentId={documentId}
                    collectionId={document.data.collectionId}
                    me={me.data}
                    profile={document.data.git ? gitProfile : fullProfile}
                    {...(document.data.editable
                      ? {
                          onCover: (attachmentId: string) => {
                            cover.mutate(attachmentId)
                          },
                        }
                      : {})}
                  />
                </PersonCards>
              ),
            })}
        {...(document.data.editable
          ? {
              onRemoveCover: () => {
                cover.mutate(null)
              },
              emoji,
              onIcon: (chosen) => {
                icon.mutate(chosen)
              },
            }
          : {})}
      />
      {icon.isError ? <ErrorNotice error={icon.error} /> : null}
      {/* The server takes only a raster image the document holds as its cover (decision-22). */}
      {cover.isError ? (
        cover.error instanceof ApiError && cover.error.status === 400 ? (
          <div role="alert">
            <Trans>A drawing (SVG) cannot be a cover; choose a photo or picture.</Trans>
          </div>
        ) : (
          <ErrorNotice error={cover.error} />
        )
      ) : null}
      <div className="print:hidden">
        <DocumentTagsBar document={document.data} />
        {/* A bound subtree's mark, and the form "Connect to git…" opens. */}
        {bindable ? (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <GitBindingMark
              target={documentTarget(documentId)}
              name={document.data.title}
              mayBind={mayBind}
              connecting={connecting}
              onConnectingDone={() => {
                setConnecting(false)
              }}
            />
          </div>
        ) : null}
      </div>
      <PreviousNext {...around(siblings.data?.documents ?? [], documentId)} />
    </>
  )
}

export const Route = createFileRoute('/documents/$documentId')({ component: DocumentRoute })
