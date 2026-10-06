// A document, read (FR-B-04; the editor arrives with S3). A container (frontend.md §2).
import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { api } from '../api/client.ts'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { DocumentPage } from '../views/documents.tsx'

const DocumentRoute = () => {
  const { documentId } = Route.useParams()
  const document = useQuery({
    queryKey: ['document', documentId],
    queryFn: async () => api.document(documentId),
  })
  if (document.isPending) return <Loading />
  if (document.isError) return <ErrorNotice error={document.error} />
  return <DocumentPage document={document.data} />
}

export const Route = createFileRoute('/documents/$documentId')({ component: DocumentRoute })
