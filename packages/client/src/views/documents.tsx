// A collection's documents, a new document, a document (FR-B-04): views render what they are given.
import type { Document, DocumentSummary, NewDocument as Created } from '@homelab/contract/content'
import { Trans } from '@lingui/react/macro'
import { Button, Form, Input, Label, Link, TextField } from 'react-aria-components'
import { ErrorNotice } from '../ui/feedback.tsx'

interface DocumentsProps {
  readonly name: string
  readonly documents: readonly DocumentSummary[]
}

export const Documents = ({ name, documents }: DocumentsProps) => (
  <section>
    <h1>{name}</h1>
    {documents.length === 0 ? (
      <p>
        <Trans>This collection has no documents yet.</Trans>
      </p>
    ) : (
      <ul>
        {documents.map((document) => (
          <li key={document.id}>
            <Link href={`/documents/${encodeURIComponent(document.id)}`}>{document.title}</Link>
          </li>
        ))}
      </ul>
    )}
  </section>
)

interface NewDocumentProps {
  readonly onCreate: (document: Created) => void
  readonly error?: unknown
}

export const NewDocument = ({ onCreate, error }: NewDocumentProps) => (
  <Form
    onSubmit={(event) => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      const title = form.get('title')
      onCreate({ title: typeof title === 'string' ? title : '' })
    }}
  >
    <TextField name="title" isRequired>
      <Label>
        <Trans>Title</Trans>
      </Label>
      <Input />
    </TextField>
    {error === undefined ? null : <ErrorNotice error={error} />}
    <Button type="submit">
      <Trans>Create document</Trans>
    </Button>
  </Form>
)

// The body is empty until the editor arrives (S3).
export const DocumentPage = ({ document }: { readonly document: Document }) => (
  <article>
    <h1>{document.title}</h1>
    {document.body === '' ? (
      <p>
        <Trans>This document is empty.</Trans>
      </p>
    ) : (
      <p>{document.body}</p>
    )}
  </article>
)
