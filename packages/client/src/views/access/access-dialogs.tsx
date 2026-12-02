// The three access screens of the agreed prototype: a shared collection's roles, a document's own
// permissions, and a personal collection's invitations (FR-A-07, FR-A-08, FR-A-12, FR-A-13, FR-A-19).
// Views: each receives what is there and reports what the member changes.
import type { DocumentPermissions, Role } from '@homelab/contract/content'
import { Trans, useLingui } from '@lingui/react/macro'
import { X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import {
  Button,
  Dialog,
  Heading,
  Label,
  Modal,
  ModalOverlay,
  RadioButton,
  RadioField,
  RadioGroup,
} from 'react-aria-components'
import { ApiError } from '../../api/api.ts'
import { ErrorNotice } from '../../ui/feedback.tsx'
import { primary, secondary } from '../../ui/styles.ts'
import { AccessEditor, type Entry, type Level } from './access-editor.tsx'
import { narrowing, personKey, rights, subjectOf, type Narrowing, type Person } from './people.ts'

export const AccessDialog = ({
  heading,
  isOpen,
  onClose,
  children,
  narrow = false,
}: {
  readonly heading: string
  readonly isOpen: boolean
  readonly onClose: () => void
  readonly children: ReactNode
  // One or two fields: a dialog as wide as they need, not the access editor's width.
  readonly narrow?: boolean
}) => {
  const { t } = useLingui()
  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      isDismissable
      // Above the navigation drawer, which opens it at 360 px (z-20), as the other dialogs (the live session of
      // 2026-12-01).
      className="fixed inset-0 z-30 grid place-items-center bg-ink/30 p-4"
    >
      <Modal
        className={`max-h-[90vh] w-full ${narrow ? 'max-w-md' : 'max-w-xl'} overflow-auto rounded-panel border border-line bg-raised p-5 text-ink shadow-dialog`}
      >
        <Dialog className="grid gap-4 outline-none">
          {/* The title and the close button on one line, the button beside the title's text. */}
          <div className="flex items-center gap-2">
            <Heading slot="title" className="m-0 flex-1 text-lg font-semibold">
              {heading}
            </Heading>
            <Button
              onPress={onClose}
              aria-label={t`Close`}
              className="grid size-8 place-items-center rounded-control text-muted outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"
            >
              <X size={16} aria-hidden />
            </Button>
          </div>
          {children}
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}

interface Search {
  readonly query: string
  readonly onQueryChange: (query: string) => void
  readonly found: readonly Person[]
}

const Footer = ({
  canChange,
  onClose,
  onSave,
  isSaving,
}: {
  readonly canChange: boolean
  readonly onClose: () => void
  readonly onSave?: () => void
  readonly isSaving?: boolean
}) => (
  <div className="flex justify-end gap-2">
    {canChange && onSave !== undefined ? (
      <>
        <Button onPress={onClose} className={secondary}>
          <Trans>Cancel</Trans>
        </Button>
        <Button onPress={onSave} isDisabled={isSaving === true} className={primary}>
          <Trans>Save</Trans>
        </Button>
      </>
    ) : (
      <Button onPress={onClose} className={primary}>
        <Trans>Done</Trans>
      </Button>
    )}
  </div>
)

type RoleLevel = Role['right']

// A shared collection's roles, changed by its collection administrators and saved at once (FR-A-07).
export const RolesPanel = ({
  entries,
  canChange,
  search,
  onClose,
  onSave,
  isSaving,
  error,
}: {
  readonly entries: readonly Entry<RoleLevel>[]
  readonly canChange: boolean
  readonly search: Search
  readonly onClose: () => void
  readonly onSave: (roles: readonly Role[]) => void
  readonly isSaving?: boolean
  readonly error?: unknown
}) => {
  const { t } = useLingui()
  const [edited, setEdited] = useState(entries)
  const levels: readonly Level<RoleLevel>[] = [
    { id: rights.read, label: t`Reader` },
    { id: rights.edit, label: t`Writer` },
    { id: rights.admin, label: t`Collection administrator` },
  ]
  return (
    <>
      <p className="text-[14px] text-muted">
        <Trans>
          Readers read and comment; writers also create, edit, move and narrow documents; collection
          administrators also give these roles. Without a collection administrator, the system’s
          administrators are.
        </Trans>
      </p>
      <AccessEditor
        entries={edited}
        levels={levels}
        everyoneLevels={[rights.read, rights.edit]}
        canChange={canChange}
        {...search}
        onAdd={(person, level) => {
          setEdited([...edited, { person, level }])
        }}
        onLevel={(person, level) => {
          setEdited(
            edited.map((entry) =>
              personKey(entry.person) === personKey(person) ? { person, level } : entry,
            ),
          )
        }}
        onRemove={(person) => {
          setEdited(edited.filter((entry) => personKey(entry.person) !== personKey(person)))
        }}
      />
      {error === undefined ? null : <ErrorNotice error={error} />}
      <Footer
        canChange={canChange}
        onClose={onClose}
        onSave={() => {
          onSave(edited.map(({ person, level }) => ({ right: level, subject: subjectOf(person) })))
        }}
        {...(isSaving === undefined ? {} : { isSaving })}
      />
    </>
  )
}

const OwnList = ({
  label,
  mode,
  onMode,
  people,
  onPeople,
  canChange,
  search,
}: {
  readonly label: string
  readonly mode: Narrowing
  readonly onMode: (mode: Narrowing) => void
  readonly people: readonly Person[]
  readonly onPeople: (people: readonly Person[]) => void
  readonly canChange: boolean
  readonly search: Search
}) => {
  const { t } = useLingui()
  return (
    <section className="grid gap-2">
      <RadioGroup
        value={mode}
        onChange={(value) => {
          onMode(value === narrowing.only ? narrowing.only : narrowing.inherit)
        }}
        isDisabled={!canChange}
        className="grid gap-1"
      >
        <Label className="text-[14px] font-semibold">{label}</Label>
        <RadioField value={narrowing.inherit} className="flex">
          <RadioButton className="group flex cursor-pointer items-center gap-2 text-[14px]">
            <span
              aria-hidden
              className="grid size-4 place-items-center rounded-full border border-control group-data-focus-visible:ring-2 group-data-focus-visible:ring-accent"
            >
              <span className="size-2 rounded-full group-data-selected:bg-accent" />
            </span>
            <Trans>As the level above</Trans>
          </RadioButton>
        </RadioField>
        <RadioField value={narrowing.only} className="flex">
          <RadioButton className="group flex cursor-pointer items-center gap-2 text-[14px]">
            <span
              aria-hidden
              className="grid size-4 place-items-center rounded-full border border-control group-data-focus-visible:ring-2 group-data-focus-visible:ring-accent"
            >
              <span className="size-2 rounded-full group-data-selected:bg-accent" />
            </span>
            <Trans>Only these people and groups</Trans>
          </RadioButton>
        </RadioField>
      </RadioGroup>
      {mode === narrowing.only ? (
        <AccessEditor
          entries={people.map((person) => ({ person, level: 'yes' as const }))}
          levels={[{ id: 'yes', label: t`Included` }]}
          canChange={canChange}
          {...search}
          onAdd={(person) => {
            onPeople([...people, person])
          }}
          onRemove={(person) => {
            onPeople(people.filter((each) => personKey(each) !== personKey(person)))
          }}
        />
      ) : null}
    </section>
  )
}

// A document's own read and edit lists, each as the level above or narrower (FR-A-08, FR-A-09).
export const DocumentPermissionsPanel = ({
  read,
  edit,
  canChange,
  search,
  onClose,
  onSave,
  isSaving,
  error,
}: {
  readonly read: readonly Person[] | null
  readonly edit: readonly Person[] | null
  readonly canChange: boolean
  readonly search: Search
  readonly onClose: () => void
  readonly onSave: (permissions: DocumentPermissions) => void
  readonly isSaving?: boolean
  readonly error?: unknown
}) => {
  const { t } = useLingui()
  const [readMode, setReadMode] = useState<Narrowing>(
    read === null ? narrowing.inherit : narrowing.only,
  )
  const [editMode, setEditMode] = useState<Narrowing>(
    edit === null ? narrowing.inherit : narrowing.only,
  )
  const [readers, setReaders] = useState(read ?? [])
  const [editors, setEditors] = useState(edit ?? [])
  const [empty, setEmpty] = useState(false)
  const widened = error instanceof ApiError && error.status === 400
  return (
    <>
      <OwnList
        label={t`Who can read`}
        mode={readMode}
        onMode={setReadMode}
        people={readers}
        onPeople={setReaders}
        canChange={canChange}
        search={search}
      />
      <OwnList
        label={t`Who can edit`}
        mode={editMode}
        onMode={setEditMode}
        people={editors}
        onPeople={setEditors}
        canChange={canChange}
        search={search}
      />
      <p className="text-[13px] text-muted">
        <Trans>A document never gives more than the level above it.</Trans>
      </p>
      {empty ? (
        <p role="alert" className="text-[14px] text-danger">
          <Trans>Add someone to each list you narrow, or keep it as the level above.</Trans>
        </p>
      ) : null}
      {widened ? (
        <p role="alert" className="text-[14px] text-danger">
          <Trans>This would give someone more than the level above gives them.</Trans>
        </p>
      ) : error === undefined ? null : (
        <ErrorNotice error={error} />
      )}
      <Footer
        canChange={canChange}
        onClose={onClose}
        onSave={() => {
          const tooFew =
            (readMode === narrowing.only && readers.length === 0) ||
            (editMode === narrowing.only && editors.length === 0)
          setEmpty(tooFew)
          if (tooFew) return
          onSave({
            read: readMode === narrowing.only ? readers.map(subjectOf) : null,
            edit: editMode === narrowing.only ? editors.map(subjectOf) : null,
          })
        }}
        {...(isSaving === undefined ? {} : { isSaving })}
      />
    </>
  )
}

type InvitedLevel = 'read' | 'edit'

// A personal collection's invitations: its owner invites and withdraws at once (FR-A-19).
export const InvitationsPanel = ({
  entries,
  canChange,
  search,
  onInvite,
  onWithdraw,
  onClose,
  error,
}: {
  readonly entries: readonly Entry<InvitedLevel>[]
  readonly canChange: boolean
  readonly search: Search
  readonly onInvite: (person: Person, level: InvitedLevel) => void
  readonly onWithdraw: (person: Person) => void
  readonly onClose: () => void
  readonly error?: unknown
}) => {
  const { t } = useLingui()
  return (
    <>
      <p className="text-[14px] text-muted">
        <Trans>
          A member you invite gets in once they accept; a group’s members get in at once. A personal
          collection is never open to every member.
        </Trans>
      </p>
      <AccessEditor
        entries={entries}
        levels={[
          { id: rights.read, label: t`Can read` },
          { id: rights.edit, label: t`Can edit` },
        ]}
        canChange={canChange}
        {...search}
        onAdd={onInvite}
        onRemove={onWithdraw}
      />
      {error === undefined ? null : <ErrorNotice error={error} />}
      <Footer canChange={false} onClose={onClose} />
    </>
  )
}
