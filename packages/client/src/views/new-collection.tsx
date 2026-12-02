// Creating a collection: personal for anyone, shared for administrators, with its roles chosen at once
// (FR-B-01, FR-B-16, FR-A-07). Alone in the desktop app, a collection of one's own, a git one only with the
// computer's git (FR-G-23, FR-G-25).
import type { NewCollection as Created } from '@homelab/contract/content'
import { Trans, useLingui } from '@lingui/react/macro'
import { useState, type ReactNode } from 'react'
import {
  Button,
  Form,
  Input,
  Label,
  RadioButton,
  RadioField,
  RadioGroup,
  Text,
  TextField,
} from 'react-aria-components'
import { ErrorNotice } from '../ui/feedback.tsx'
import { control, primary, secondary } from '../ui/styles.ts'
import { AccessEditor, type Entry } from './access/access-editor.tsx'
import { personKey, rights, subjectOf, type Person } from './access/people.ts'
import {
  defaultKind,
  defaultStorage,
  gitDownloads,
  gitStorage,
  localKind,
  missingGit,
  usableGit,
  type GitState,
  kindOf,
  storageOf,
  type Kind,
  type Storage,
} from './kinds.ts'

interface Search {
  readonly query: string
  readonly onQueryChange: (query: string) => void
  readonly found: readonly Person[]
}

interface NewCollectionProps {
  readonly isAdmin: boolean
  // Finding people for a shared collection's roles.
  readonly search?: Search
  readonly onCreate: (collection: Created) => void
  readonly error?: unknown
  // The desktop app's local mode: no kind to choose and no one to give a role to.
  readonly local?: boolean
  // Whether the computer's git can be used for a git collection; usable when not said.
  readonly git?: GitState
  // The dialog closed without making one.
  readonly onCancel?: () => void
}

// One choice of a radio group, as the agreed prototype draws it.
const Choice = ({ value, children }: { readonly value: string; readonly children: ReactNode }) => (
  <RadioField value={value} className="flex">
    <RadioButton className="group inline-flex cursor-pointer items-center gap-2 py-1">
      <span
        aria-hidden
        className="grid size-4 place-items-center rounded-full border border-control group-data-focus-visible:ring-2 group-data-focus-visible:ring-accent"
      >
        <span className="size-2 rounded-full group-data-selected:bg-accent" />
      </span>
      {children}
    </RadioButton>
  </RadioField>
)

export const NewCollection = ({
  isAdmin,
  search,
  onCreate,
  error,
  local = false,
  git = usableGit,
  onCancel,
}: NewCollectionProps) => {
  const { t } = useLingui()
  // Alone, a collection is the person's own and needs no kind: made as the kind git collections are (FR-G-23).
  const [kind, setKind] = useState<Kind>(local ? localKind : defaultKind)
  // Chosen once, for a shared collection: a personal one binds its own repository in S9 (FR-B-01, FR-B-16).
  const [storage, setStorage] = useState<Storage>(defaultStorage)
  const [roles, setRoles] = useState<readonly Entry<'read' | 'edit' | 'admin'>[]>([])
  return (
    <Form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        const name = form.get('name')
        onCreate({
          name: typeof name === 'string' ? name : '',
          kind,
          ...(kind !== defaultKind && storage === gitStorage ? { storage } : {}),
          ...(kind === defaultKind || roles.length === 0
            ? {}
            : {
                roles: roles.map(({ person, level }) => ({
                  right: level,
                  subject: subjectOf(person),
                })),
              }),
        })
      }}
    >
      <TextField name="name" isRequired className="grid gap-1">
        <Label>
          <Trans>Name</Trans>
        </Label>
        <Input className={control} />
      </TextField>
      {isAdmin && !local ? (
        <RadioGroup
          className="grid gap-1"
          value={kind}
          onChange={(value) => {
            setKind(kindOf(value))
          }}
        >
          <Label>
            <Trans>Kind</Trans>
          </Label>
          <Choice value="personal">
            <Trans>Personal</Trans>
          </Choice>
          <Choice value="shared">
            <Trans>Shared</Trans>
          </Choice>
        </RadioGroup>
      ) : null}
      {kind === defaultKind ? null : (
        <RadioGroup
          className="grid gap-1"
          value={storage}
          onChange={(value) => {
            setStorage(storageOf(value))
          }}
        >
          <Label>
            <Trans>Storage</Trans>
          </Label>
          <Choice value={defaultStorage}>
            <Trans>Database</Trans>
          </Choice>
          <Choice value={gitStorage}>
            <Trans>Git repository</Trans>
          </Choice>
          {storage === gitStorage && git !== usableGit ? (
            <p role="alert" className="m-0 text-[13px] text-danger">
              {/* On a server it is the server's git that is missing, not the member's computer's. */}
              {!local ? (
                git === missingGit ? (
                  <Trans>
                    A git collection needs git on the server, and the server has none. Ask whoever
                    runs it to install git, then create the collection again.
                  </Trans>
                ) : (
                  <Trans>
                    The git on the server is too old: it has known flaws. Ask whoever runs it to
                    update git, then create the collection again.
                  </Trans>
                )
              ) : git === missingGit ? (
                <Trans>
                  A git collection needs git, and this computer has none. Install it from{' '}
                  <a href={gitDownloads} target="_blank" rel="noreferrer" className="underline">
                    git-scm.com
                  </a>
                  , then create the collection again.
                </Trans>
              ) : (
                <Trans>
                  The git on this computer is too old: it has known flaws. Update it from{' '}
                  <a href={gitDownloads} target="_blank" rel="noreferrer" className="underline">
                    git-scm.com
                  </a>
                  , then create the collection again.
                </Trans>
              )}
            </p>
          ) : storage === gitStorage ? (
            <Text slot="description" className="text-[13px] text-muted">
              <Trans>
                Every document is a markdown file and every version is a commit, readable with git
                alone. The editor offers what plain markdown writes. It cannot be changed later.
              </Trans>
            </Text>
          ) : null}
        </RadioGroup>
      )}
      {kind !== defaultKind && search !== undefined && !local ? (
        <fieldset className="grid gap-2">
          <legend className="text-[14px] font-semibold">
            <Trans>Who has access</Trans>
          </legend>
          <AccessEditor
            entries={roles}
            levels={[
              { id: rights.read, label: t`Reader` },
              { id: rights.edit, label: t`Writer` },
              { id: rights.admin, label: t`Collection administrator` },
            ]}
            everyoneLevels={[rights.read, rights.edit]}
            canChange
            {...search}
            onAdd={(person, level) => {
              setRoles([...roles, { person, level }])
            }}
            onLevel={(person, level) => {
              setRoles(
                roles.map((entry) =>
                  personKey(entry.person) === personKey(person) ? { person, level } : entry,
                ),
              )
            }}
            onRemove={(person) => {
              setRoles(roles.filter((entry) => personKey(entry.person) !== personKey(person)))
            }}
          />
        </fieldset>
      ) : null}
      {kind === defaultKind ? (
        // What a personal collection is, said quietly under the choice, as a field's description.
        <p className="-mt-2 mb-0 text-[13px] text-muted">
          <Trans>
            Only you can see a personal collection, and those you invite. It is private within the
            system, not from whoever runs the server.
          </Trans>
        </p>
      ) : null}
      {error === undefined ? null : <ErrorNotice error={error} />}
      {/* The dialog's actions at its end, the one that makes it last (the live session of 2026-12-01). */}
      <div className="flex justify-end gap-2">
        {onCancel === undefined ? null : (
          <Button onPress={onCancel} className={secondary}>
            <Trans>Cancel</Trans>
          </Button>
        )}
        <Button type="submit" className={primary}>
          <Trans>Create collection</Trans>
        </Button>
      </div>
    </Form>
  )
}
