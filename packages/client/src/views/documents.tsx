// A collection's documents and the member's role there, a new document, a document with where it is
// (FR-A-13, FR-B-04, FR-F-07): views render what they are given.
import type {
  Collection,
  DocumentSummary,
  DocumentView,
  NewDocument as Created,
  TemplateList,
} from '@homelab/contract/content'
import type { Icon } from '@homelab/contract/icons'
import { Trans, useLingui } from '@lingui/react/macro'
import { ChevronDown, Plus } from 'lucide-react'
import {
  Button,
  Form,
  Label,
  Link,
  ListBox,
  ListBoxItem,
  Popover,
  Select,
  SelectValue,
} from 'react-aria-components'
import type { ReactNode } from 'react'
import { ErrorNotice } from '../ui/feedback.tsx'
import { action, control, menuItem, quiet } from '../ui/styles.ts'
import { attachmentAddress } from './address.ts'
import { GitMark } from '../ui/git-mark.tsx'
import { gitStorage, type Storage } from './kinds.ts'
import { ItemIcon } from '../ui/item-icon.tsx'
import { TitleField } from '../ui/title-field.tsx'
import { EmojiText } from '../ui/emoji-text.tsx'
import { ChooseIcon } from './icon-picker.tsx'

interface DocumentsProps {
  readonly name: string
  readonly icon?: Icon | null
  readonly yourRole?: Collection['role']
  readonly documents: readonly DocumentSummary[]
  // Given to whoever may change the icon, with whether emoji are on (FR-B-20).
  readonly onIcon?: (icon: Icon | null) => void
  readonly emoji?: boolean
  // Its description, under its title (FR-B-19).
  readonly description?: ReactNode
  // Kept in a git repository (FR-B-02).
  readonly storage?: Storage
  // A bound collection's own mark, with its details (FR-G-17); the plain one otherwise.
  readonly gitMark?: ReactNode
  // Given to whoever may rename it: its collection administrators, a personal one's owner (FR-A-07).
  readonly onRename?: () => void
  // What may be done to the collection, beside its title: people, export and import (the owner's live session
  // of 2026-12-01: the page read as a page, not a stack of buttons).
  readonly actions?: ReactNode
  // A document's children, read by the container, for the whole tree to show (the live session of 2026-12-01).
  readonly branchOf?: (documentId: string) => ReactNode
  // For whoever may write here: a new document, added at the end of the tree (FR-A-13).
  readonly newDocument?: ReactNode
}

// One level of the collection's tree: a document with children holds the next level, under a rule.
export const DocumentList = ({
  documents,
  branchOf,
}: {
  readonly documents: readonly DocumentSummary[]
  readonly branchOf?: ((documentId: string) => ReactNode) | undefined
}) => (
  <ul className="m-0 grid gap-1 p-0">
    {documents.map((document) => (
      <li key={document.id} className="grid gap-1">
        {/* 24 px a row: a link's target never closer to the next than WCAG 2.5.8 allows. */}
        <div className="flex min-h-6 items-center gap-2">
          <ItemIcon icon={document.icon} folder={document.hasChildren} />
          <Link href={`/documents/${encodeURIComponent(document.id)}`}>
            <EmojiText text={document.title} />
          </Link>
        </div>
        {document.hasChildren && branchOf !== undefined ? (
          <div className="ms-2 border-s border-line ps-4">{branchOf(document.id)}</div>
        ) : null}
      </li>
    ))}
  </ul>
)

// The icon beside a title: a button to change it when that is allowed.
const TitleIcon = ({
  icon,
  folder,
  onIcon,
  emoji = false,
}: {
  readonly icon: Icon | null
  readonly folder: boolean
  readonly onIcon?: ((icon: Icon | null) => void) | undefined
  readonly emoji?: boolean | undefined
}) =>
  onIcon === undefined ? (
    <ItemIcon icon={icon} folder={folder} size={26} />
  ) : (
    <ChooseIcon icon={icon} folder={folder} size={26} emoji={emoji} onChoose={onIcon} />
  )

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
    <span>
      <Trans>Your role: {roleName}</Trans>
    </span>
  )
}

export const Documents = ({
  name,
  icon = null,
  yourRole,
  documents,
  onIcon,
  emoji,
  description,
  storage,
  gitMark,
  onRename,
  actions,
  branchOf,
  newDocument,
}: DocumentsProps) => (
  <section aria-labelledby="collection-title">
    {/* Beside the heading, not in it: the heading is the title alone; the actions to its right, as a
        document's (task-134). */}
    <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
      <TitleIcon icon={icon} folder onIcon={onIcon} emoji={emoji} />
      <h1 id="collection-title" className="mb-0 min-w-0">
        <EmojiText text={name} />
      </h1>
      {storage === gitStorage ? (gitMark ?? <GitMark />) : null}
      {onRename === undefined ? null : (
        <Button onPress={onRename} className={quiet}>
          <Trans>Rename</Trans>
        </Button>
      )}
      {actions === undefined ? null : (
        <div className="ms-auto flex flex-wrap items-start gap-2 print:hidden">{actions}</div>
      )}
    </div>
    {/* Who the member is here, quietly under the title, as a document's byline. */}
    {yourRole === undefined ? null : (
      <p className="mt-1 mb-0 text-[13px] text-muted">
        <Role of={yourRole} />
      </p>
    )}
    {/* The description is the page's text, read as a document is. */}
    {description === undefined ? null : <div className="mt-6">{description}</div>}
    <h2 className="mt-10 mb-2">
      <Trans>Documents</Trans>
    </h2>
    {documents.length === 0 ? (
      <p className="text-muted">
        <Trans>This collection has no documents yet.</Trans>
      </p>
    ) : (
      <DocumentList documents={documents} branchOf={branchOf} />
    )}
    {newDocument === undefined ? null : <div className="mt-2">{newDocument}</div>}
  </section>
)

interface NewDocumentProps {
  readonly onCreate: (document: Created) => void
  readonly error?: unknown
  // The collection's templates, which a new document may start from (FR-B-11).
  readonly templates?: TemplateList['templates']
}

export const NewDocument = ({ onCreate, error, templates = [] }: NewDocumentProps) => {
  const { t } = useLingui()
  return (
    <Form
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        const title = form.get('title')
        const templateId = form.get('templateId')
        const given = typeof title === 'string' && title.trim() !== '' ? title : undefined
        onCreate({
          ...(given === undefined ? {} : { title: given }),
          ...(typeof templateId === 'string' && templateId !== '' ? { templateId } : {}),
        })
      }}
      // A row at the end of the tree, not a section of its own: its icon where a document's is, the field
      // saying what it adds (the owner's live session of 2026-12-01).
      className="flex flex-wrap items-center gap-2"
    >
      <Plus size={16} aria-hidden className="shrink-0 text-muted" />
      {templates.length === 0 ? null : (
        <Select name="templateId" defaultValue="" className="grid gap-1">
          <Label className="sr-only">
            <Trans>Start from</Trans>
          </Label>
          <Button className={`${control} flex w-64 items-center justify-between gap-2 text-left`}>
            <SelectValue />
            <ChevronDown size={16} aria-hidden />
          </Button>
          <Popover className="min-w-64 rounded-panel border border-line bg-raised p-1 shadow-raise">
            <ListBox className="text-[14px] outline-none">
              <ListBoxItem id="" className={menuItem}>
                {t`An empty document`}
              </ListBoxItem>
              {templates.map((template) => (
                <ListBoxItem
                  key={template.id}
                  id={template.id}
                  textValue={template.title}
                  className={menuItem}
                >
                  <EmojiText text={template.title} />
                </ListBoxItem>
              ))}
            </ListBox>
          </Popover>
        </Select>
      )}
      {/* With a template, a title left empty is the template's. */}
      <TitleField required={templates.length === 0} placeholder={t`New document`} />
      {error === undefined ? null : <ErrorNotice error={error} />}
      <Button type="submit" className={action}>
        <Trans>Create document</Trans>
      </Button>
    </Form>
  )
}

interface DocumentPageProps {
  readonly document: DocumentView
  readonly collectionName?: string
  readonly onIcon?: (icon: Icon | null) => void
  readonly emoji?: boolean
  // The document's text, open in the editor; without it, its markdown as plain text.
  readonly body?: ReactNode
  // The cover taken away, for whoever may edit the document (FR-C-10).
  readonly onRemoveCover?: () => void
  // What may be done to the document, beside its title.
  readonly actions?: ReactNode
  // Who changed it last, under its title.
  readonly byline?: ReactNode
}

// Where the document is, top first: its collection, then every document above it (FR-F-07); not the document
// itself, whose title is right below.
const Breadcrumbs = ({ document, collectionName = '' }: DocumentPageProps) => {
  const { t } = useLingui()
  return (
    <nav aria-label={t`Breadcrumbs`} className="print:hidden">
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
      </ol>
    </nav>
  )
}

export const DocumentPage = ({
  document,
  collectionName,
  onIcon,
  emoji,
  body,
  onRemoveCover,
  actions,
  byline,
}: DocumentPageProps) => (
  <article>
    <Breadcrumbs
      document={document}
      {...(collectionName === undefined ? {} : { collectionName })}
    />
    {document.cover === null ? null : (
      <div className="mb-3 print:hidden">
        {/* Decoration: what the image shows is the document's, described in its text. */}
        <img
          src={attachmentAddress(document.cover)}
          alt=""
          className="block max-h-56 w-full rounded-panel object-cover"
        />
        {onRemoveCover === undefined ? null : (
          <Button onPress={onRemoveCover} className={`${quiet} mt-1`}>
            <Trans>Remove cover</Trans>
          </Button>
        )}
      </div>
    )}
    {/* The title, and what may be done to the document beside it: at hand while reading and writing. */}
    <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1">
      <TitleIcon icon={document.icon} folder={false} onIcon={onIcon} emoji={emoji} />
      <h1 className="mb-0 min-w-0 flex-1 basis-56">
        <EmojiText text={document.title} />
      </h1>
      {actions}
    </div>
    {byline}
    {body ??
      (document.body === '' ? (
        <p>
          <Trans>This document is empty.</Trans>
        </p>
      ) : (
        <p>{document.body}</p>
      ))}
  </article>
)
