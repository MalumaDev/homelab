// Archived and trashed documents: the notice on a document, and the lists a member may read, as in the
// agreed prototype (FR-B-07 to FR-B-09). Views: each receives what is there and reports what the member does.
import type { DocumentStatus, StatusList as Listed } from '@homelab/contract/content'
import { Trans, useLingui } from '@lingui/react/macro'
import { Archive, RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button, Link } from 'react-aria-components'
import { action, danger, secondary } from '../ui/styles.ts'
import { collectionHref } from './binding-data.ts'
import { documentHref, shortDate } from './sharing-data.ts'
import { EmojiText } from '../ui/emoji-text.tsx'

interface StatusNoticeProps {
  readonly status: DocumentStatus
  // Whether this document was moved there, or one above it.
  readonly own: boolean
  readonly editable: boolean
  readonly onRestore: () => void
  readonly onDelete: () => void
}

export const StatusNotice = ({ status, own, editable, onRestore, onDelete }: StatusNoticeProps) => {
  const [asking, setAsking] = useState(false)
  if (status === 'active') return null
  const trashed = status === 'trashed'
  const offer = own && editable
  return (
    <div
      className={`my-3 flex gap-3 rounded-panel border p-3 text-[14px] ${trashed ? 'border-danger' : 'border-line bg-sunken'}`}
    >
      {trashed ? (
        <Trash2 size={18} aria-hidden className="mt-0.5 shrink-0 text-danger" />
      ) : (
        <Archive size={18} aria-hidden className="mt-0.5 shrink-0 text-muted" />
      )}
      <div className="grid flex-1 gap-2">
        <p>
          {!own ? (
            trashed ? (
              <Trans>
                This document is in the trash with a document above it: restoring that one brings it
                back.
              </Trans>
            ) : (
              <Trans>This document is archived with a document above it.</Trans>
            )
          ) : trashed ? (
            <Trans>
              This document is in the trash: it is hidden everywhere until it is restored.
            </Trans>
          ) : (
            <Trans>
              This document is archived: it is hidden from the tree, and search marks it as
              archived.
            </Trans>
          )}
        </p>
        {!offer ? null : asking ? (
          <div role="alert" className="grid gap-2">
            <p className="font-semibold">
              <Trans>
                Delete this document and every document under it for good? This cannot be undone.
              </Trans>
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                onPress={() => {
                  setAsking(false)
                }}
                className={secondary}
              >
                <Trans>Cancel</Trans>
              </Button>
              <Button onPress={onDelete} className={danger}>
                <Trans>Delete permanently</Trans>
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button onPress={onRestore} className={action}>
              {trashed ? <RotateCcw size={16} aria-hidden /> : <Archive size={16} aria-hidden />}
              {trashed ? <Trans>Restore</Trans> : <Trans>Unarchive</Trans>}
            </Button>
            {trashed ? (
              <Button
                onPress={() => {
                  setAsking(true)
                }}
                className={`inline-flex items-center gap-1.5 ${danger}`}
              >
                <Trash2 size={16} aria-hidden />
                <Trans>Delete permanently</Trans>
              </Button>
            ) : null}
          </div>
        )}
      </div>
    </div>
  )
}

// A personal collection an administrator archived (FR-B-17): read only, by everyone, until restored.
// Archived by an administrator, or moved from the desktop app onto a server, with where it went (FR-B-17, FR-G-27).
export const ArchivedCollectionNotice = ({
  movedTo = null,
}: {
  readonly movedTo?: string | null
}) => (
  <div className="my-3 flex gap-3 rounded-panel border border-line bg-sunken p-3 text-[14px]">
    <Archive size={18} aria-hidden className="mt-0.5 shrink-0 text-muted" />
    {movedTo === null ? (
      <p className="m-0">
        <Trans>
          An administrator archived this collection: everyone reads it, no one changes it, and its
          links do not open, until an administrator restores it.
        </Trans>
      </p>
    ) : (
      <p className="m-0">
        <Trans>
          This collection was moved onto a server: here it is read-only. It goes on{' '}
          <a href={movedTo} target="_blank" rel="noreferrer" className="font-semibold underline">
            where it went
          </a>
          .
        </Trans>
      </p>
    )}
  </div>
)

interface StatusListProps {
  readonly status: 'archived' | 'trashed'
  readonly documents: readonly Readonly<Listed['documents'][number]>[]
  // Personal collections an administrator archived, read-only until restored (FR-B-17).
  readonly collections?: readonly {
    readonly id: string
    readonly name: string
    readonly movedTo?: string | null
  }[]
}

// The archived or trashed documents a member may read, each the one moved there (FR-B-07).
export const StatusList = ({ status, documents, collections = [] }: StatusListProps) => {
  const { i18n } = useLingui()
  const trashed = status === 'trashed'
  return (
    <section className="grid gap-3">
      <h1>{trashed ? <Trans>Trash</Trans> : <Trans>Archive</Trans>}</h1>
      <p className="text-[14px] text-muted">
        {trashed ? (
          <Trans>Documents in the trash are hidden everywhere until they are restored.</Trans>
        ) : (
          <Trans>Archived documents are hidden from the tree; they can be unarchived.</Trans>
        )}
      </p>
      {collections.length === 0 ? null : (
        <section aria-labelledby="archived-collections" className="grid gap-2">
          <h2 id="archived-collections" className="m-0 text-[15px]">
            <Trans>Archived collections</Trans>
          </h2>
          <p className="m-0 text-[14px] text-muted">
            <Trans>
              An administrator archived them: you read them, no one changes them, and their links do
              not open until an administrator restores them.
            </Trans>
          </p>
          <ul className="grid divide-y divide-line rounded-panel border border-line">
            {collections.map((collection) => (
              <li key={collection.id} className="px-3 py-2">
                <Link
                  href={collectionHref(collection.id)}
                  className="font-semibold hover:underline"
                >
                  <EmojiText text={collection.name} />
                </Link>
                {collection.movedTo == null ? null : (
                  <span className="ml-2 text-[13px] text-muted">
                    <Trans>moved onto a server</Trans>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {documents.length === 0 && collections.length > 0 ? null : documents.length === 0 ? (
        <p className="text-muted">
          {trashed ? <Trans>The trash is empty.</Trans> : <Trans>Nothing is archived.</Trans>}
        </p>
      ) : (
        <ul className="grid divide-y divide-line rounded-panel border border-line">
          {documents.map((document) => (
            <li key={document.id} className="flex flex-wrap items-baseline gap-x-3 px-3 py-2">
              <Link href={documentHref(document.id)} className="font-semibold hover:underline">
                <EmojiText text={document.title} />
              </Link>
              {document.changedAt === null ? null : (
                <span className="text-[13px] text-muted">
                  {shortDate(document.changedAt, i18n.locale)}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
