// The administration's Members and groups page, as the agreed prototype draws its tab: each member with their
// e-mail, the groups the provider last reported and their last sign-in, searched; the groups with how many members
// each has. Nothing here changes them: the provider does (FR-G-11). A view.
import type { AdminMembers as Listed } from '@homelab/contract/admin-members'
import { Trans, useLingui } from '@lingui/react/macro'
import { Search, Shield, Users } from 'lucide-react'
import { useState } from 'react'
import { Input, SearchField } from 'react-aria-components'
import { control, tableCell, tableHead } from '../ui/styles.ts'
import { memberMatches } from './admin-members-data.ts'
import { timeAgo } from './notifications-data.ts'

export interface AdminMembersProps {
  readonly listed: Listed
  readonly now: Date
}

export const AdminMembers = ({ listed, now }: AdminMembersProps) => {
  const { t, i18n } = useLingui()
  const [query, setQuery] = useState('')
  const shown = listed.members.filter((each) => memberMatches(each, query))
  return (
    <section className="grid gap-5">
      <header className="grid gap-1">
        <h1 className="mb-0 flex items-center gap-2">
          <Users size={22} aria-hidden />
          <Trans>Members and groups</Trans>
        </h1>
        <p className="m-0 text-muted">
          <Trans>
            Members and groups are managed at the identity provider. This list shows what it
            reported at each member’s last sign-in.
          </Trans>
        </p>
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
    </section>
  )
}
