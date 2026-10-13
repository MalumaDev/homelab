// Creating a collection: personal for anyone, shared for administrators, with its roles chosen at once
// (FR-B-01, FR-B-16, FR-A-07).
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
import { AccessEditor, type Entry } from './access/access-editor.tsx'
import { personKey, rights, subjectOf, type Person } from './access/people.ts'
import {
  defaultKind,
  defaultStorage,
  gitStorage,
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

export const NewCollection = ({ isAdmin, search, onCreate, error }: NewCollectionProps) => {
  const { t } = useLingui()
  const [kind, setKind] = useState<Kind>(defaultKind)
  // Chosen once, for a shared collection: a personal one binds its own repository in S9 (FR-B-01, FR-B-16).
  const [storage, setStorage] = useState<Storage>(defaultStorage)
  const [roles, setRoles] = useState<readonly Entry<'read' | 'edit' | 'admin'>[]>([])
  return (
    <Form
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
      <TextField name="name" isRequired>
        <Label>
          <Trans>Name</Trans>
        </Label>
        <Input />
      </TextField>
      {isAdmin ? (
        <RadioGroup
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
          {storage === gitStorage ? (
            <Text slot="description" className="text-[13px] text-muted">
              <Trans>
                Every document is a markdown file and every version is a commit, readable with git
                alone. The editor offers what plain markdown writes. It cannot be changed later.
              </Trans>
            </Text>
          ) : null}
        </RadioGroup>
      )}
      {kind !== defaultKind && search !== undefined ? (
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
        <p>
          <Trans>
            Only you can see a personal collection, and those you invite. It is private within the
            system, not from whoever runs the server.
          </Trans>
        </p>
      ) : null}
      {error === undefined ? null : <ErrorNotice error={error} />}
      <Button type="submit">
        <Trans>Create collection</Trans>
      </Button>
    </Form>
  )
}
