// The administration's Members and groups page, as the agreed prototype draws its tab: each member with their
// e-mail, the groups the provider last reported and their last sign-in, searched; the groups with how many members
// each has. A member of the provider is changed at the provider (FR-G-11); where local accounts are on, an account
// is made, renamed and regrouped, given a temporary password, disabled and enabled here (FR-A-21, FR-A-22). A view.
import type { AdminMember, AdminMembers as Listed } from '@homelab/contract/admin-members'
import { Trans, useLingui } from '@lingui/react/macro'
import { Search, Shield, UserPlus, Users } from 'lucide-react'
import { useState } from 'react'
import { Button, Input, SearchField } from 'react-aria-components'
import { action, control, quiet, tableCell, tableHead } from '../ui/styles.ts'
import { AccountForm, TemporaryForm, type AccountValues } from './account-form.tsx'
import { AccessDialog } from './access/access-dialogs.tsx'
import { memberMatches } from './admin-members-data.ts'
import { timeAgo } from './notifications-data.ts'

// What administrators do to local accounts; each settles once the server has answered.
export interface AccountActions {
  readonly onMake: (account: AccountValues) => Promise<unknown>
  readonly onChange: (
    id: string,
    change: { readonly name: string; readonly groups: readonly string[] },
  ) => Promise<unknown>
  readonly onDisabled: (id: string, disabled: boolean) => Promise<unknown>
  readonly onTemporary: (id: string, password: string) => Promise<unknown>
}

export interface AdminMembersProps {
  readonly listed: Listed
  readonly now: Date
  // Where local accounts are on (FR-A-02).
  readonly accounts?: AccountActions
  // The administrator looking, whose own account is never disabled here (AC-A-21-3).
  readonly selfId?: string
}

type Opened =
  { readonly type: 'new' } | { readonly type: 'edit' | 'password'; readonly member: AdminMember }

// A local account's name, state and actions, in its row.
const AccountCell = ({
  member,
  accounts,
  onOpen,
  own,
}: {
  readonly member: AdminMember
  readonly accounts: AccountActions
  readonly onOpen: (opened: Opened) => void
  readonly own: boolean
}) => {
  const { t } = useLingui()
  const account = member.account
  if (account === null)
    return (
      <span className="text-muted">
        <Trans>Identity provider</Trans>
      </span>
    )
  return (
    <span className="flex flex-wrap items-center gap-1">
      <span className="me-1">{account.username}</span>
      {account.disabled ? (
        <span className="rounded-full bg-sunken px-2 py-0.5 text-[12px]">
          <Trans>Disabled</Trans>
        </span>
      ) : null}
      {account.paused ? (
        <span className="rounded-full bg-sunken px-2 py-0.5 text-[12px]">
          <Trans>Paused</Trans>
        </span>
      ) : null}
      <Button
        aria-label={t`Edit ${member.name}`}
        onPress={() => {
          onOpen({ type: 'edit', member })
        }}
        className={quiet}
      >
        <Trans>Edit</Trans>
      </Button>
      <Button
        aria-label={t`Temporary password for ${member.name}`}
        onPress={() => {
          onOpen({ type: 'password', member })
        }}
        className={quiet}
      >
        <Trans>Temporary password</Trans>
      </Button>
      {own ? null : (
        <Button
          aria-label={account.disabled ? t`Enable ${member.name}` : t`Disable ${member.name}`}
          onPress={() => {
            void accounts.onDisabled(member.id, !account.disabled)
          }}
          className={quiet}
        >
          {account.disabled ? <Trans>Enable</Trans> : <Trans>Disable</Trans>}
        </Button>
      )}
    </span>
  )
}

export const AdminMembers = ({ listed, now, accounts, selfId }: AdminMembersProps) => {
  const { t, i18n } = useLingui()
  const [query, setQuery] = useState('')
  const [opened, setOpened] = useState<Opened | null>(null)
  const [error, setError] = useState<unknown>(undefined)
  const shown = listed.members.filter((each) => memberMatches(each, query))
  const close = () => {
    setOpened(null)
    setError(undefined)
  }
  // Closed once done; left open with the refusal otherwise.
  const settle = (asked: Promise<unknown>) => {
    asked.then(close, setError)
  }
  const heading =
    opened === null || opened.type === 'new'
      ? t`New account`
      : opened.type === 'edit'
        ? t`Edit ${opened.member.name}`
        : t`Temporary password for ${opened.member.name}`
  return (
    <section className="grid gap-5">
      <header className="grid gap-1">
        <h1 className="mb-0 flex items-center gap-2">
          <Users size={22} aria-hidden />
          <Trans>Members and groups</Trans>
        </h1>
        <p className="m-0 text-muted">
          {accounts === undefined ? (
            <Trans>
              Members and groups are managed at the identity provider. This list shows what it
              reported at each member’s last sign-in.
            </Trans>
          ) : (
            <Trans>
              Members of the identity provider are managed there, and this list shows what it
              reported at their last sign-in. Local accounts are managed here.
            </Trans>
          )}
        </p>
        {accounts === undefined ? null : (
          <Button
            onPress={() => {
              setOpened({ type: 'new' })
            }}
            className={`${action} mt-2 justify-self-start`}
          >
            <UserPlus size={16} aria-hidden />
            <Trans>New account</Trans>
          </Button>
        )}
      </header>
      <SearchField
        value={query}
        onChange={setQuery}
        aria-label={t`Search members`}
        className="relative max-w-sm"
      >
        <Search
          size={16}
          aria-hidden
          className="pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 text-muted"
        />
        <Input placeholder={t`Search members`} className={`${control} w-full ps-8`} />
      </SearchField>
      <section
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrolled sideways at phone width, so reachable by keyboard (WCAG 2.1.1), as the audit's table is
        tabIndex={0}
        aria-label={t`Members`}
        className="overflow-x-auto"
      >
        <table className="w-full border-collapse text-[14px]">
          <thead>
            <tr>
              <th scope="col" className={tableHead}>
                <Trans>Member</Trans>
              </th>
              <th scope="col" className={tableHead}>
                <Trans>E-mail</Trans>
              </th>
              <th scope="col" className={tableHead}>
                <Trans>Groups</Trans>
              </th>
              <th scope="col" className={tableHead}>
                <Trans>Last sign-in</Trans>
              </th>
              {accounts === undefined ? null : (
                <th scope="col" className={tableHead}>
                  <Trans>Account</Trans>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {shown.map((each) => (
              <tr key={each.id}>
                <td className={tableCell}>
                  {each.name}
                  {each.isAdmin ? (
                    <span className="ms-2 inline-flex items-center gap-1 rounded-full bg-sunken px-2 py-0.5 text-[12px]">
                      <Shield size={12} aria-hidden />
                      <Trans>Administrator</Trans>
                    </span>
                  ) : null}
                </td>
                <td className={`${tableCell} break-all`}>{each.email ?? ''}</td>
                <td className={tableCell}>{each.groups.join(', ')}</td>
                <td className={`${tableCell} whitespace-nowrap`}>
                  {timeAgo(each.lastSignInAt, i18n.locale, now)}
                </td>
                {accounts === undefined ? null : (
                  <td className={tableCell}>
                    <AccountCell
                      member={each}
                      accounts={accounts}
                      onOpen={setOpened}
                      own={each.id === selfId}
                    />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 ? (
          <p className="mt-3 mb-0 text-muted">
            <Trans>No member matches.</Trans>
          </p>
        ) : null}
      </section>
      <section aria-labelledby="groups-heading" className="grid gap-2">
        <h2
          id="groups-heading"
          className="m-0 text-[12px] font-semibold tracking-wider text-muted uppercase"
        >
          <Trans>Groups</Trans>
        </h2>
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {listed.groups.map((each) => (
            <li
              key={each.name}
              className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-[13px]"
            >
              <Users size={14} aria-hidden />
              {each.name} · <Trans>{each.members.length} members</Trans>
            </li>
          ))}
        </ul>
      </section>
      {accounts === undefined ? null : (
        <AccessDialog heading={heading} isOpen={opened !== null} onClose={close}>
          {opened?.type === 'password' ? (
            <TemporaryForm
              onSubmit={(password) => {
                settle(accounts.onTemporary(opened.member.id, password))
              }}
              error={error}
            />
          ) : (
            <AccountForm
              known={listed.groups.map((each) => each.name)}
              {...(opened?.type === 'edit' ? { member: opened.member } : {})}
              onSubmit={(values) => {
                settle(
                  opened?.type === 'edit'
                    ? accounts.onChange(opened.member.id, values)
                    : accounts.onMake(values),
                )
              }}
              error={error}
            />
          )}
        </AccessDialog>
      )}
    </section>
  )
}
