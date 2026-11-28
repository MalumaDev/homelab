// The member's git credentials (FR-G-18), as the agreed prototype draws them: their own and those shared with them,
// each by name and kind, never its value; their own with whom it is shared and the bindings that use it, renamed,
// shared, deleted, a deletion saying first which bindings it stops. A view: the container reads and saves.
import type { Credential, CredentialSharing, NewCredential } from '@homelab/contract/credentials'
import { Trans, useLingui } from '@lingui/react/macro'
import { KeyRound, Plus } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import {
  Button,
  Form,
  Input,
  Label,
  RadioButton,
  RadioField,
  RadioGroup,
  TextArea,
  TextField,
} from 'react-aria-components'
import { AccessDialog } from './access/access-dialogs.tsx'
import { AccessEditor } from './access/access-editor.tsx'
import type { Person } from './access/people.ts'
import {
  credentialFrom,
  deleting,
  entriesOf,
  fields,
  kindOf,
  noAutofill,
  renaming,
  sharing,
  sharingOf,
  sshKind,
  tokenKind,
  use,
  type CredentialKind,
  type Open,
} from './credentials-data.ts'
import {
  control,
  danger,
  primary,
  secondary,
  tableCell,
  tableHead,
  textArea,
} from '../ui/styles.ts'

export interface CredentialsProps {
  readonly credentials: readonly Credential[]
  // Members and groups found by what is typed, for sharing.
  readonly search: {
    readonly query: string
    readonly onQueryChange: (query: string) => void
    readonly found: readonly Person[]
  }
  readonly onAdd: (credential: NewCredential) => void
  readonly onRename: (id: string, name: string) => void
  // Absent alone in the desktop app, with no one to share with (FR-G-23).
  readonly onShare?: (id: string, sharing: CredentialSharing) => void
  readonly onDelete: (id: string) => void
  // A message after a change, said politely.
  readonly said?: string | undefined
}

// One choice of a radio group, as the agreed prototype draws it.
export const Choice = ({
  value,
  children,
}: {
  readonly value: string
  readonly children: ReactNode
}) => (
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

export const Credentials = ({
  credentials,
  search,
  onAdd,
  onRename,
  onShare,
  onDelete,
  said,
}: CredentialsProps) => {
  const { t } = useLingui()
  const [open, setOpen] = useState<{ readonly kind: Open; readonly credential: Credential }>()
  const [adding, setAdding] = useState(false)
  const [kind, setKind] = useState<CredentialKind>(tokenKind)
  const [renamed, setRenamed] = useState('')
  const helpId = useId()
  const close = () => {
    setOpen(undefined)
  }
  return (
    <section className="grid gap-4">
      <div>
        <h1 className="mb-1 flex items-center gap-2">
          <KeyRound size={22} aria-hidden />
          <Trans>Your git credentials</Trans>
        </h1>
        <p className="m-0 text-muted">
          <Trans>
            Tokens and SSH keys you added. Only you can use one until you share it; no one sees its
            value again, you included.
          </Trans>
        </p>
      </div>
      {said === undefined ? null : <output className="block">{said}</output>}
      {credentials.length === 0 ? (
        <p className="m-0">
          <Trans>You have no credential yet, and none is shared with you.</Trans>
        </p>
      ) : (
        <section
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrolled sideways at phone width, so reachable by keyboard (WCAG 2.1.1), as the audit's table is
          tabIndex={0}
          aria-label={t`Your git credentials`}
          className="overflow-x-auto"
        >
          <table className="w-full border-collapse text-[14px]">
            <thead>
              <tr>
                <th scope="col" className={tableHead}>
                  <Trans>Name</Trans>
                </th>
                <th scope="col" className={tableHead}>
                  <Trans>Shared with</Trans>
                </th>
                <th scope="col" className={tableHead}>
                  <Trans>Used by</Trans>
                </th>
                <th scope="col" className={tableHead} aria-label={t`Actions`} />
              </tr>
            </thead>
            <tbody>
              {credentials.map((credential) => (
                <tr key={credential.id}>
                  <td className={tableCell}>
                    <div className="font-semibold">{credential.name}</div>
                    <div className="text-[13px] text-muted">
                      {credential.kind === 'ssh' ? (
                        <Trans>SSH key</Trans>
                      ) : (
                        <Trans>HTTPS token</Trans>
                      )}
                      {' · '}
                      {credential.mine ? (
                        <Trans>yours</Trans>
                      ) : (
                        <Trans>shared by {credential.owner.name}</Trans>
                      )}
                    </div>
                  </td>
                  <td className={tableCell}>
                    {credential.sharing === null
                      ? '—'
                      : [
                          ...credential.sharing.groups,
                          ...credential.sharing.members.map((member) => member.name),
                        ].join(', ') || t`No one`}
                  </td>
                  <td className={tableCell}>
                    {credential.usedBy === null
                      ? '—'
                      : credential.usedBy.map((collection) => collection.name).join(', ') ||
                        t`Not used yet`}
                  </td>
                  <td className={`${tableCell} whitespace-nowrap`}>
                    {credential.mine ? (
                      <div className="flex gap-2">
                        {onShare === undefined ? null : (
                          <Button
                            className={secondary}
                            onPress={() => {
                              setOpen({ kind: sharing, credential })
                            }}
                            aria-label={t`Share ${credential.name}`}
                          >
                            <Trans>Share</Trans>
                          </Button>
                        )}
                        <Button
                          className={secondary}
                          onPress={() => {
                            setRenamed(credential.name)
                            setOpen({ kind: renaming, credential })
                          }}
                          aria-label={t`Rename ${credential.name}`}
                        >
                          <Trans>Rename</Trans>
                        </Button>
                        <Button
                          className={danger}
                          onPress={() => {
                            setOpen({ kind: deleting, credential })
                          }}
                          aria-label={t`Delete ${credential.name}`}
                        >
                          <Trans>Delete</Trans>
                        </Button>
                      </div>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {adding ? (
        <Form
          className="grid max-w-xl gap-3 rounded-panel border border-line p-4"
          onSubmit={(event) => {
            event.preventDefault()
            onAdd(credentialFrom(new FormData(event.currentTarget), kind))
            setAdding(false)
          }}
        >
          <h2 className="m-0 text-[16px]">
            <Trans>Add a credential</Trans>
          </h2>
          <TextField name={fields.name} isRequired className="grid gap-1">
            <Label>
              <Trans>Name</Trans>
            </Label>
            <Input className={control} autoComplete={noAutofill} />
          </TextField>
          <RadioGroup
            value={kind}
            onChange={(value) => {
              setKind(kindOf(value))
            }}
            className="grid gap-1"
          >
            <Label>
              <Trans>Kind</Trans>
            </Label>
            <div className="flex flex-wrap gap-4">
              <Choice value={tokenKind}>
                <Trans>HTTPS token</Trans>
              </Choice>
              <Choice value={sshKind}>
                <Trans>SSH key</Trans>
              </Choice>
            </div>
          </RadioGroup>
          {kind === tokenKind ? (
            <>
              <TextField name={fields.user} className="grid gap-1">
                <Label>
                  <Trans>User name (optional)</Trans>
                </Label>
                <Input className={control} autoComplete={noAutofill} />
              </TextField>
              <TextField
                name={fields.secret}
                type="password"
                isRequired
                className="grid gap-1"
                aria-describedby={helpId}
              >
                <Label>
                  <Trans>Token</Trans>
                </Label>
                <Input className={control} autoComplete={noAutofill} />
              </TextField>
            </>
          ) : (
            <TextField
              name={fields.secret}
              isRequired
              className="grid gap-1"
              aria-describedby={helpId}
            >
              <Label>
                <Trans>Private key</Trans>
              </Label>
              <TextArea className={`${textArea} font-mono text-[12px]`} rows={4} />
            </TextField>
          )}
          <p id={helpId} className="m-0 text-[13px] text-muted">
            <Trans>Stored encrypted; never shown again.</Trans>
          </p>
          <div className="flex gap-2">
            <Button
              className={secondary}
              onPress={() => {
                setAdding(false)
              }}
            >
              <Trans>Cancel</Trans>
            </Button>
            <Button type="submit" className={primary}>
              <Trans>Add the credential</Trans>
            </Button>
          </div>
        </Form>
      ) : (
        <div>
          <Button
            className={primary}
            onPress={() => {
              setAdding(true)
            }}
          >
            <Plus size={16} aria-hidden />
            <Trans>Add a credential</Trans>
          </Button>
        </div>
      )}
      <AccessDialog
        heading={open === undefined ? '' : t`Share “${open.credential.name}”`}
        isOpen={open?.kind === sharing}
        onClose={close}
      >
        <p className="m-0 text-[14px] text-muted">
          <Trans>
            Whoever you share it with can use it in their bindings, never see it. By default it is
            shared with no one.
          </Trans>
        </p>
        {open?.kind === sharing ? (
          <AccessEditor
            entries={entriesOf(open.credential)}
            levels={[{ id: use, label: t`Can use` }]}
            canChange
            {...search}
            onAdd={(person) => {
              const now = sharingOf(open.credential)
              if (person.kind === 'member')
                onShare?.(open.credential.id, { ...now, members: [...now.members, person.id] })
              if (person.kind === 'group')
                onShare?.(open.credential.id, { ...now, groups: [...now.groups, person.name] })
            }}
            onRemove={(person) => {
              const now = sharingOf(open.credential)
              onShare?.(open.credential.id, {
                members: now.members.filter((id) => person.kind !== 'member' || id !== person.id),
                groups: now.groups.filter(
                  (name) => person.kind !== 'group' || name !== person.name,
                ),
              })
            }}
          />
        ) : null}
      </AccessDialog>
      <AccessDialog
        heading={open === undefined ? '' : t`Rename “${open.credential.name}”`}
        isOpen={open?.kind === renaming}
        onClose={close}
      >
        <Form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            if (open !== undefined) onRename(open.credential.id, renamed)
            close()
          }}
        >
          <TextField value={renamed} onChange={setRenamed} isRequired className="grid gap-1">
            <Label>
              <Trans>Name</Trans>
            </Label>
            <Input className={control} autoComplete={noAutofill} />
          </TextField>
          <div>
            <Button type="submit" className={primary}>
              <Trans>Save</Trans>
            </Button>
          </div>
        </Form>
      </AccessDialog>
      <AccessDialog
        heading={open === undefined ? '' : t`Delete “${open.credential.name}”?`}
        isOpen={open?.kind === deleting}
        onClose={close}
      >
        {open?.kind === deleting && (open.credential.usedBy?.length ?? 0) > 0 ? (
          <>
            <p className="m-0">
              <Trans>These bindings stop until they are given another credential:</Trans>
            </p>
            <ul className="m-0">
              {open.credential.usedBy?.map((collection) => (
                <li key={collection.id}>{collection.name}</li>
              ))}
            </ul>
          </>
        ) : (
          <p className="m-0">
            <Trans>No binding uses it.</Trans>
          </p>
        )}
        <div className="flex gap-2">
          <Button className={secondary} onPress={close}>
            <Trans>Cancel</Trans>
          </Button>
          <Button
            className={danger}
            onPress={() => {
              if (open !== undefined) onDelete(open.credential.id)
              close()
            }}
          >
            <Trans>Delete</Trans>
          </Button>
        </div>
      </AccessDialog>
    </section>
  )
}
