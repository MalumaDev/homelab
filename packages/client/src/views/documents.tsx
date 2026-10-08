// A collection's documents and the member's role there, a new document, a document with where it is
// (FR-A-13, FR-B-04, FR-F-07): views render what they are given.
import type {
  Collection,
  DocumentSummary,
  DocumentView,
  NewDocument as Created,
} from '@homelab/contract/content'
import type { Icon } from '@homelab/contract/icons'
import { Trans, useLingui } from '@lingui/react/macro'
import { Button, Form, Link } from 'react-aria-components'
import { ErrorNotice } from '../ui/feedback.tsx'
import { ItemIcon } from '../ui/item-icon.tsx'
import { TitleField } from '../ui/title-field.tsx'
import { EmojiText } from '../ui/emoji-text.tsx'

interface DocumentsProps {
  readonly name: string
  readonly icon?: Icon | null
  readonly yourRole?: Collection['role']
  readonly documents: readonly DocumentSummary[]
}

const Role = ({ of: role }: { readonly of: Collection['role'] }) => {
  const { t } = useLingui()
  const names: Readonly<Record<Collection['role'], string>> = {
    owner: t`Owner`,
    admin: t`Collection administrator`,
    writer: t`Writer`,
    reader: t`Reader`,
  }
  const roleName = names[role]
  return (
    <p className="text-[13px] text-muted">
      <Trans>Your role: {roleName}</Trans>
    </p>
  )
}

export const Documents = ({ name, icon = null, yourRole, documents }: DocumentsProps) => (
  <section>
    <h1 className="flex items-center gap-2">
      <ItemIcon icon={icon} folder size={26} />
      <EmojiText text={name} />
    </h1>
    {yourRole === undefined ? null : <Role of={yourRole} />}
    {documents.length === 0 ? (
      <p>
        <Trans>This collection has no documents yet.</Trans>
      </p>
    ) : (
      <ul>
        {documents.map((document) => (
          <li key={document.id} className="flex items-center gap-2">
            <ItemIcon icon={document.icon} folder={document.hasChildren} />
            <Link href={`/documents/${encodeURIComponent(document.id)}`}>
              <EmojiText text={document.title} />
            </Link>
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
    <TitleField />
    {error === undefined ? null : <ErrorNotice error={error} />}
    <Button type="submit">
      <Trans>Create document</Trans>
    </Button>
  </Form>
)

interface DocumentPageProps {
  readonly document: DocumentView
  readonly collectionName?: string
}

// Where the document is, top first: its collection, then every document above it (FR-F-07).
const Breadcrumbs = ({ document, collectionName = '' }: DocumentPageProps) => {
  const { t } = useLingui()
  return (
    <nav aria-label={t`Breadcrumbs`}>
      <ol className="flex flex-wrap items-center gap-1 text-[13px] text-muted">
        {/* Shown once the collection's name is known. */}
        {collectionName === '' ? null : (
          <li>
            <Link
              href={`/collections/${encodeURIComponent(document.collectionId)}`}
              className="hover:underline"
            >
              <EmojiText text={collectionName} />
            </Link>
          </li>
        )}
        {document.ancestors.map((ancestor) => (
          <li key={ancestor.id} className="flex items-center gap-1">
            <span aria-hidden>/</span>
            <Link
              href={`/documents/${encodeURIComponent(ancestor.id)}`}
              className="hover:underline"
            >
              <EmojiText text={ancestor.title} />
            </Link>
          </li>
        ))}
        <li className="flex items-center gap-1">
          <span aria-hidden>/</span>
          <span aria-current="page">
            <EmojiText text={document.title} />
          </span>
        </li>
      </ol>
    </nav>
  )
}

// The body is empty until the editor arrives (S3).
export const DocumentPage = ({ document, collectionName }: DocumentPageProps) => (
  <article>
    <Breadcrumbs
      document={document}
      {...(collectionName === undefined ? {} : { collectionName })}
    />
    <h1 className="flex items-center gap-2">
      <ItemIcon icon={document.icon} folder={false} size={26} />
      <EmojiText text={document.title} />
    </h1>
    {document.body === '' ? (
      <p>
        <Trans>This document is empty.</Trans>
      </p>
    ) : (
      <p>{document.body}</p>
    )}
  </article>
)
