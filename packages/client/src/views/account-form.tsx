// A local account's form, as administrators fill it (FR-A-21, FR-A-22): made with a username, a name, groups and a
// temporary password; its name and groups changed; a temporary password for a forgotten one. The groups offered are
// those members have signed in with, and any other may be typed. A view.
import type { AdminMember } from '@homelab/contract/admin-members'
import { Trans, useLingui } from '@lingui/react/macro'
import { useState } from 'react'
import {
  Button,
  CheckboxButton,
  CheckboxField,
  Form,
  Input,
  Label,
  Text,
  TextField,
} from 'react-aria-components'
import { ApiError } from '../api/api.ts'
import { ErrorNotice } from '../ui/feedback.tsx'
import { control, primary } from '../ui/styles.ts'
import { groupsFrom } from './admin-members-data.ts'
import { autofill, text } from './sign-in-data.ts'

export interface AccountValues {
  readonly username: string
  readonly name: string
  readonly groups: readonly string[]
  readonly password: string
}

const Refused = ({ error }: { readonly error: unknown }) => {
  if (error === undefined) return null
  return error instanceof ApiError && error.status === 409 ? (
    <p role="alert" className="m-0 text-[14px] text-danger">
      <Trans>This username is taken.</Trans>
    </p>
  ) : (
    <ErrorNotice error={error} />
  )
}

const NewPassword = ({ label }: { readonly label: string }) => (
  <TextField
    name="password"
    type="password"
    isRequired
    minLength={12}
    maxLength={128}
    className="grid gap-1"
  >
    <Label>{label}</Label>
    <Input className={control} autoComplete={autofill.fresh} />
  </TextField>
)

export interface AccountFormProps {
  // The account changed; none to make one.
  readonly member?: AdminMember
  // The groups offered.
  readonly known: readonly string[]
  readonly onSubmit: (values: AccountValues) => void
  readonly error?: unknown
}

export const AccountForm = ({ member, known, onSubmit, error }: AccountFormProps) => {
  const { t } = useLingui()
  const [chosen, setChosen] = useState<readonly string[]>(member?.groups ?? [])
  const offered = Array.from(new Set([...known, ...(member?.groups ?? [])])).toSorted()
  return (
    <Form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        onSubmit({
          username: text(form.get('username')),
          name: text(form.get('name')),
          groups: groupsFrom(chosen, text(form.get('other'))),
          password: text(form.get('password')),
        })
      }}
    >
      {member === undefined ? (
        <TextField name="username" isRequired className="grid gap-1">
          <Label>
            <Trans>Username</Trans>
          </Label>
          <Input className={control} autoComplete={autofill.off} />
          <Text slot="description" className="text-[13px] text-muted">
            <Trans>Letters, digits, dots, dashes and underscores.</Trans>
          </Text>
        </TextField>
      ) : null}
      <TextField name="name" isRequired defaultValue={member?.name ?? ''} className="grid gap-1">
        <Label>
          <Trans>Name</Trans>
        </Label>
        <Input className={control} autoComplete={autofill.off} />
      </TextField>
      <fieldset className="grid gap-1.5">
        <legend className="mb-1 text-[14px] font-semibold">
          <Trans>Groups</Trans>
        </legend>
        {offered.map((group) => (
          <CheckboxField
            key={group}
            isSelected={chosen.includes(group)}
            onChange={(on) => {
              setChosen(on ? [...chosen, group] : chosen.filter((each) => each !== group))
            }}
          >
            <CheckboxButton className="group flex items-center gap-2 text-[14px]">
              <span
                aria-hidden
                className="grid size-4 shrink-0 place-items-center rounded-[3px] border border-control group-data-selected:bg-accent group-data-focus-visible:ring-2 group-data-focus-visible:ring-accent"
              />
              {group}
            </CheckboxButton>
          </CheckboxField>
        ))}
        <TextField name="other" className="mt-1 grid gap-1">
          <Label>
            <Trans>Other groups, separated by commas</Trans>
          </Label>
          <Input className={control} autoComplete={autofill.off} />
        </TextField>
      </fieldset>
      {member === undefined ? (
        <NewPassword label={t`Temporary password, 12 characters or more`} />
      ) : null}
      <Refused error={error} />
      <Button type="submit" className={primary}>
        {member === undefined ? <Trans>Make the account</Trans> : <Trans>Save</Trans>}
      </Button>
    </Form>
  )
}

export interface TemporaryFormProps {
  readonly onSubmit: (password: string) => void
  readonly error?: unknown
}

// A temporary password for a forgotten one: the account's sessions end, and it is changed at the next sign-in.
export const TemporaryForm = ({ onSubmit, error }: TemporaryFormProps) => {
  const { t } = useLingui()
  return (
    <Form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        onSubmit(text(form.get('password')))
      }}
    >
      <p className="m-0 text-[14px] text-muted">
        <Trans>
          The account is signed out everywhere, and asked to choose its own password at the next
          sign-in. Give the temporary one to its member yourself.
        </Trans>
      </p>
      <NewPassword label={t`Temporary password, 12 characters or more`} />
      <Refused error={error} />
      <Button type="submit" className={primary}>
        <Trans>Set the temporary password</Trans>
      </Button>
    </Form>
  )
}
