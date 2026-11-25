// The ways in (FR-A-01, FR-A-02, FR-A-05, FR-A-21 to FR-A-23): the sign-in page, with the provider's button,
// the password form, or both, as configured; the first-start page that makes the first administrator with the
// code from the server's log; the change of a temporary password asked before anything else. Views.
import { Trans, useLingui } from '@lingui/react/macro'
import { KeyRound, LogIn, LogOut } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button, Form, Input, Label, TextField } from 'react-aria-components'
import { ApiError } from '../api/api.ts'
import { ErrorNotice } from '../ui/feedback.tsx'
import { control, primary, secondary } from '../ui/styles.ts'
import { autofill, text } from './sign-in-data.ts'

// A labelled field; passwords of 12 to 128 characters where a new one is chosen (FR-A-22).
const Field = ({
  name,
  label,
  type = 'text',
  autoComplete,
  isNew = false,
}: {
  readonly name: string
  readonly label: string
  readonly type?: 'text' | 'password'
  readonly autoComplete: string
  readonly isNew?: boolean
}) => (
  <TextField
    name={name}
    type={type}
    isRequired
    className="grid gap-1 text-start"
    {...(isNew ? { minLength: 12, maxLength: 128 } : {})}
  >
    <Label>{label}</Label>
    <Input className={control} autoComplete={autoComplete} />
  </TextField>
)

const Page = ({
  icon,
  heading,
  children,
}: {
  readonly icon: ReactNode
  readonly heading: ReactNode
  readonly children: ReactNode
}) => (
  <section className="mx-auto grid max-w-sm justify-items-center gap-4 p-10 text-center">
    {icon}
    <h1>{heading}</h1>
    {children}
  </section>
)

// What a refusal says: its own sentence where there is one, else the usual notice.
const Refusal = ({
  error,
  said,
}: {
  readonly error: unknown
  readonly said: Readonly<Partial<Record<number, ReactNode>>>
}) => {
  if (error === undefined) return null
  const sentence = error instanceof ApiError ? said[error.status] : undefined
  return sentence === undefined ? (
    <ErrorNotice error={error} />
  ) : (
    <div role="alert" className="text-danger">
      {sentence}
    </div>
  )
}

export interface SignInProps {
  // Signed out a moment ago, or not signed in yet (FR-A-05).
  readonly signedOut?: boolean
  // The provider's address, when it is a way in.
  readonly provider?: string
  // The password form, when local accounts are a way in.
  readonly password: boolean
  // The first administrator still to be made (FR-A-23).
  readonly setup?: boolean
  readonly onSignIn: (account: { readonly username: string; readonly password: string }) => void
  readonly pending?: boolean
  readonly error?: unknown
}

export const SignIn = ({
  signedOut = false,
  provider,
  password,
  setup = false,
  onSignIn,
  pending = false,
  error,
}: SignInProps) => {
  const { t } = useLingui()
  return (
    <Page
      icon={
        signedOut ? (
          <LogOut size={32} aria-hidden className="text-muted" />
        ) : (
          <LogIn size={32} aria-hidden className="text-muted" />
        )
      }
      heading={signedOut ? <Trans>You are signed out</Trans> : <Trans>Sign in</Trans>}
    >
      {setup ? (
        <a href="/setup" className={`inline-flex items-center ${secondary}`}>
          <Trans>First start: make the first administrator</Trans>
        </a>
      ) : null}
      {password ? (
        <Form
          className="grid w-full gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            const form = new FormData(event.currentTarget)
            onSignIn({ username: text(form.get('username')), password: text(form.get('password')) })
          }}
        >
          <Field name="username" label={t`Username`} autoComplete={autofill.username} />
          <Field
            name="password"
            label={t`Password`}
            type="password"
            autoComplete={autofill.current}
          />
          <Refusal
            error={error}
            said={{
              401: (
                <Trans>
                  The username or the password is wrong, or the account is paused or disabled.
                </Trans>
              ),
            }}
          />
          <Button type="submit" isDisabled={pending} className={primary}>
            {signedOut ? <Trans>Sign in again</Trans> : <Trans>Sign in</Trans>}
          </Button>
        </Form>
      ) : null}
      {provider === undefined ? null : (
        <a href={provider} className={`inline-flex items-center ${password ? secondary : primary}`}>
          {password ? (
            <Trans>Sign in with the team’s provider</Trans>
          ) : signedOut ? (
            <Trans>Sign in again</Trans>
          ) : (
            <Trans>Sign in</Trans>
          )}
        </a>
      )}
    </Page>
  )
}

export interface FirstAdministratorProps {
  // False once an administrator exists (FR-A-23).
  readonly needed: boolean
  readonly onMake: (first: {
    readonly code: string
    readonly username: string
    readonly name: string
    readonly password: string
  }) => void
  readonly pending?: boolean
  readonly error?: unknown
}

export const FirstAdministrator = ({
  needed,
  onMake,
  pending = false,
  error,
}: FirstAdministratorProps) => {
  const { t } = useLingui()
  const exists = (
    <p>
      <Trans>An administrator exists already.</Trans>{' '}
      <a href="/sign-in" className="text-accent underline">
        <Trans>Sign in</Trans>
      </a>
    </p>
  )
  return (
    <Page
      icon={<KeyRound size={32} aria-hidden className="text-muted" />}
      heading={<Trans>The first administrator</Trans>}
    >
      {needed ? (
        <Form
          className="grid w-full gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            const form = new FormData(event.currentTarget)
            onMake({
              code: text(form.get('code')),
              username: text(form.get('username')),
              name: text(form.get('name')),
              password: text(form.get('password')),
            })
          }}
        >
          <p className="text-[14px] text-muted">
            <Trans>
              The server wrote a one-time code to its log at start. Give it here to make the first
              administrator’s account.
            </Trans>
          </p>
          <Field name="code" label={t`Code from the log`} autoComplete={autofill.off} />
          <Field name="username" label={t`Username`} autoComplete={autofill.username} />
          <Field name="name" label={t`Name`} autoComplete={autofill.name} />
          <Field
            name="password"
            label={t`Password, 12 characters or more`}
            type="password"
            autoComplete={autofill.fresh}
            isNew
          />
          <Refusal
            error={error}
            said={{
              403: <Trans>This is not the code from the server’s log.</Trans>,
              404: exists,
            }}
          />
          <Button type="submit" isDisabled={pending} className={primary}>
            <Trans>Make the administrator</Trans>
          </Button>
        </Form>
      ) : (
        exists
      )}
    </Page>
  )
}

export interface PasswordChangeProps {
  readonly onChange: (change: { readonly current: string; readonly password: string }) => void
  // Asked after a temporary password, with the way out; else the member's own choice.
  readonly onSignOut?: () => void
  // Changed a moment ago.
  readonly done?: boolean
  readonly pending?: boolean
  readonly error?: unknown
}

// A member's own password changed by giving the current one: asked after a temporary password, before anything
// else, or chosen from the account menu (FR-A-22).
export const PasswordChange = ({
  onChange,
  onSignOut,
  done = false,
  pending = false,
  error,
}: PasswordChangeProps) => {
  const { t } = useLingui()
  const temporary = onSignOut !== undefined
  return (
    <Page
      icon={<KeyRound size={32} aria-hidden className="text-muted" />}
      heading={
        temporary ? <Trans>Choose your own password</Trans> : <Trans>Change your password</Trans>
      }
    >
      <Form
        className="grid w-full gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          onChange({ current: text(form.get('current')), password: text(form.get('password')) })
        }}
      >
        {temporary ? (
          <p className="text-[14px] text-muted">
            <Trans>
              Your password is a temporary one, given by an administrator. Choose your own before
              going on.
            </Trans>
          </p>
        ) : null}
        <Field
          name="current"
          label={temporary ? t`Temporary password` : t`Current password`}
          type="password"
          autoComplete={autofill.current}
        />
        <Field
          name="password"
          label={t`New password, 12 characters or more`}
          type="password"
          autoComplete={autofill.fresh}
          isNew
        />
        <Refusal
          error={error}
          said={{
            403: temporary ? (
              <Trans>The temporary password is wrong.</Trans>
            ) : (
              <Trans>The current password is wrong.</Trans>
            ),
          }}
        />
        {done ? (
          <output className="text-[14px]">
            <Trans>Password changed.</Trans>
          </output>
        ) : null}
        <Button type="submit" isDisabled={pending} className={primary}>
          <Trans>Save the password</Trans>
        </Button>
        {temporary ? (
          <Button onPress={onSignOut} className={secondary}>
            <Trans>Sign out</Trans>
          </Button>
        ) : null}
      </Form>
    </Page>
  )
}
