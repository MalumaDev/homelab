// A document, read (FR-B-04; the editor arrives with S3). A container (frontend.md §2).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { Trans } from '@lingui/react/macro'
import { ApiError } from '../api/api.ts'
import { api } from '../api/client.ts'
import { DocumentAccess } from '../shell/access.tsx'
import {
  DocumentActions,
  DocumentOutputs,
  DocumentStatusNotice,
  DocumentTagsBar,
} from '../shell/document-actions.tsx'
import { DocumentEditorContainer } from '../shell/document-editor.tsx'
import { useEmojiOn, useIconChoice } from '../shell/icon-choice.ts'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { DocumentPage } from '../views/documents.tsx'

const DocumentRoute = () => {
  const { documentId } = Route.useParams()
  const collections = useQuery({ queryKey: ['collections'], queryFn: api.collections })
  const document = useQuery({
    queryKey: ['document', documentId],
    queryFn: async () => api.document(documentId),
  })
  const emoji = useEmojiOn()
  const me = useQuery({ queryKey: ['me'], queryFn: api.me })
  const icon = useIconChoice(async (chosen) => api.setDocumentIcon(documentId, chosen))
  const queryClient = useQueryClient()
  const cover = useMutation({
    mutationFn: async (attachmentId: string | null) => api.setCover(documentId, attachmentId),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ['document', documentId] }),
  })
  if (document.isPending) return <Loading />
  if (document.isError) return <ErrorNotice error={document.error} />
  const collectionName = collections.data?.collections.find(
    (each) => each.id === document.data.collectionId,
  )?.name
  return (
    <>
      <div className="print:hidden">
        <DocumentStatusNotice document={document.data} />
      </div>
      <DocumentPage
        document={document.data}
        {...(collectionName === undefined ? {} : { collectionName })}
        {...(me.data === undefined
          ? {}
          : {
              body: (
                <DocumentEditorContainer
                  key={documentId}
                  documentId={documentId}
                  me={me.data}
                  {...(document.data.editable
                    ? {
                        onCover: (attachmentId: string) => {
                          cover.mutate(attachmentId)
                        },
                      }
                    : {})}
                />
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
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <DocumentAccess document={document.data} />
          <DocumentActions document={document.data} />
          <DocumentOutputs document={document.data} />
        </div>
      </div>
    </>
  )
}

export const Route = createFileRoute('/documents/$documentId')({ component: DocumentRoute })
