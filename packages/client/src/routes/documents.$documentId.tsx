// A document, read (FR-B-04; the editor arrives with S3). A container (frontend.md §2).
import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { api } from '../api/client.ts'
import { DocumentAccess } from '../shell/access.tsx'
import {
  DocumentActions,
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
  if (document.isPending) return <Loading />
  if (document.isError) return <ErrorNotice error={document.error} />
  const collectionName = collections.data?.collections.find(
    (each) => each.id === document.data.collectionId,
  )?.name
  return (
    <>
      <DocumentStatusNotice document={document.data} />
      <DocumentPage
        document={document.data}
        {...(collectionName === undefined ? {} : { collectionName })}
        {...(me.data === undefined
          ? {}
          : {
              body: (
                <DocumentEditorContainer key={documentId} documentId={documentId} me={me.data} />
              ),
            })}
        {...(document.data.editable
          ? {
              emoji,
              onIcon: (chosen) => {
                icon.mutate(chosen)
              },
            }
          : {})}
      />
      {icon.isError ? <ErrorNotice error={icon.error} /> : null}
      <DocumentTagsBar document={document.data} />
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <DocumentAccess document={document.data} />
        <DocumentActions document={document.data} />
      </div>
    </>
  )
}

export const Route = createFileRoute('/documents/$documentId')({ component: DocumentRoute })
