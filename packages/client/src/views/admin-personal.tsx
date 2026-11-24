// The administration's Personal collections page (FR-A-20, FR-A-18): each collection with its owner, name and number
// of members with access, nothing more; opened only through emergency access, its reason asked and its time said;
// while it lasts, the time left, the way in, "End now" and the collection's links in a section of their own, each
// revocable. Each is also given to another member, or archived and restored, with a reason, nothing in it read
// (FR-B-17). A view.
import type { PersonalCollection } from '@homelab/contract/admin-emergency'
import type { ShareList } from '@homelab/contract/shares'
import { Plural, Trans, useLingui } from '@lingui/react/macro'
import {
  Archive,
  ChevronDown,
  Ellipsis,
  Lock,
  RotateCcw,
  ShieldAlert,
  UserRound,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import {
  Button,
  Form,
  Label,
  Link,
  ListBox,
  ListBoxItem,
  Menu,
  MenuItem,
  MenuTrigger,
  Popover,
  Select,
  SelectValue,
  TextArea,
  TextField,
} from 'react-aria-components'
import {
  control,
  danger,
  iconButton,
  menuItem,
  primary,
  secondary,
  tableCell,
  tableHead,
  textArea,
} from '../ui/styles.ts'
import { AccessDialog } from './access/access-dialogs.tsx'
import {
  emergencyAction,
  inEmergency,
  isPersonalAction,
  minutesLeft,
  type PersonalAction,
} from './admin-personal-data.ts'
import { collectionHref } from './binding-data.ts'
import { shortDate } from './sharing-data.ts'

export interface AdminPersonalProps {
  readonly collections: readonly PersonalCollection[]
  // How long an emergency access lasts, as the deployment sets it.
  readonly minutes: number
  readonly now: Date
  readonly onStart: (collection: PersonalCollection, reason: string) => void
  readonly onEnd: (collection: PersonalCollection) => void
  // Each collection in emergency access's links section, by its identifier, from the container.
  readonly links: Readonly<Record<string, ReactNode>>
  // Who a collection may be given to: every member but the administrator.
  readonly members: readonly { readonly id: string; readonly name: string }[]
  readonly onGive: (collection: PersonalCollection, to: string, reason: string) => void
  readonly onArchive: (collection: PersonalCollection, archived: boolean, reason: string) => void
}

export const AdminPersonal = ({
  collections,
  minutes,
  now,
  onStart,
  onEnd,
  links,
  members,
  onGive,
  onArchive,
}: AdminPersonalProps) => {
  const { t } = useLingui()
  const [asking, setAsking] = useState<{
    readonly collection: PersonalCollection
    readonly action: PersonalAction
  }>()
  const [reason, setReason] = useState('')
  const [to, setTo] = useState('')
  const open = collections.filter((each) => inEmergency(each, now))
  const ask = (collection: PersonalCollection, action: PersonalAction) => {
    setReason('')
    setTo('')
    setAsking({ collection, action })
  }
  const asked = asking?.collection
  const askedName = asked?.name ?? ''
  const owner = asked?.owner.name ?? ''
  const action = asking?.action
  const ready = reason.trim() !== '' && (action !== 'give' || to !== '')
  const headings: Record<PersonalAction, string> = {
    emergency: t`Emergency access to ${askedName}`,
    give: t`Give ${askedName} to another member`,
    archive: t`Archive ${askedName}`,
    restore: t`Restore ${askedName}`,
  }
  const submits: Record<PersonalAction, ReactNode> = {
    emergency: <Trans>Start emergency access</Trans>,
    give: <Trans>Give it</Trans>,
    archive: <Trans>Archive it</Trans>,
    restore: <Trans>Restore</Trans>,
  }
  const explained: Record<PersonalAction, ReactNode> = {
    emergency: (
      <Trans>
        You will read it, and change nothing, for{' '}
        <Plural value={minutes} one="# minute" other="# minutes" />. Its owner is told, with the
        reason; every document you open is audited.
      </Trans>
    ),
    give: (
      <Trans>
        You read nothing in it. It becomes the chosen member’s; {owner} and they are told, with the
        reason.
      </Trans>
    ),
    archive: (
      <Trans>
        Everyone with access still reads it; no one changes it, it leaves every sidebar and its
        links stop working, until it is restored. {owner} is told, with the reason.
      </Trans>
    ),
    restore: (
      <Trans>
        It can be changed again and its links work again. {owner} is told, with the reason.
      </Trans>
    ),
  }
  return (
    <section className="grid gap-5">
      <header className="grid gap-1">
        <h1 className="mb-0 flex items-center gap-2">
          <Lock size={22} aria-hidden />
          <Trans>Personal collections</Trans>
        </h1>
        <p className="m-0 text-muted">
          <Trans>
            Their content is their owners’. You open one only through emergency access: with a
            reason, told to its owner, read-only and for a limited time, every document you open
            audited.
          </Trans>
        </p>
      </header>
      <section
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrolled sideways at phone width, so reachable by keyboard (WCAG 2.1.1), as the audit's table is
        tabIndex={0}
        aria-label={t`Personal collections`}
        className="overflow-x-auto"
      >
        <table className="w-full border-collapse text-[14px]">
          <thead>
            <tr>
              <th scope="col" className={tableHead}>
                <Trans>Name</Trans>
              </th>
              <th scope="col" className={tableHead}>
                <Trans>Owner</Trans>
              </th>
              <th scope="col" className={tableHead}>
                <Trans>Members with access</Trans>
              </th>
              <th scope="col" className={tableHead}>
                <span className="sr-only">{t`Action`}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {collections.map((each) => (
              <tr key={each.id}>
                <td className={tableCell}>
                  {each.name}
                  {each.archived ? (
                    <span className="ml-2 text-[13px] text-muted">
                      <Trans>Archived</Trans>
                    </span>
                  ) : null}
                </td>
                <td className={tableCell}>{each.owner.name}</td>
                <td className={tableCell}>{each.members}</td>
                <td className={`${tableCell} text-end`}>
                  <div className="inline-flex items-center gap-2">
                    {inEmergency(each, now) ? (
                      <span className="text-[13px] text-muted">
                        <Trans>In emergency access</Trans>
                      </span>
                    ) : (
                      <Button
                        onPress={() => {
                          ask(each, emergencyAction)
                        }}
                        aria-label={t`Emergency access to ${each.name}`}
                        className={`inline-flex items-center gap-1.5 whitespace-nowrap ${secondary}`}
                      >
                        <ShieldAlert size={16} aria-hidden />
                        <Trans>Emergency access…</Trans>
                      </Button>
                    )}
                    <MenuTrigger>
                      <Button aria-label={t`More for ${each.name}`} className={iconButton}>
                        <Ellipsis size={16} aria-hidden />
                      </Button>
                      <Popover className="rounded-panel border border-line bg-raised p-1 shadow-raise">
                        <Menu
                          aria-label={t`More for ${each.name}`}
                          onAction={(key) => {
                            if (isPersonalAction(key)) ask(each, key)
                          }}
                          className="grid min-w-52 text-[14px] outline-none"
                        >
                          <MenuItem id="give" className={`gap-2 ${menuItem}`}>
                            <UserRound size={16} aria-hidden />
                            <Trans>Give to another member…</Trans>
                          </MenuItem>
                          {each.archived ? (
                            <MenuItem id="restore" className={`gap-2 ${menuItem}`}>
                              <RotateCcw size={16} aria-hidden />
                              <Trans>Restore…</Trans>
                            </MenuItem>
                          ) : (
                            <MenuItem id="archive" className={`gap-2 ${menuItem}`}>
                              <Archive size={16} aria-hidden />
                              <Trans>Archive…</Trans>
                            </MenuItem>
                          )}
                        </Menu>
                      </Popover>
                    </MenuTrigger>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {collections.length === 0 ? (
          <p className="mt-3 mb-0 text-muted">
            <Trans>No personal collection yet.</Trans>
          </p>
        ) : null}
      </section>
      {open.map((each) => (
        <section
          key={each.id}
          aria-label={t`Emergency access to ${each.name}`}
          className="grid gap-3 rounded-panel border border-danger bg-raised p-4"
        >
          <EmergencyLine collection={each} now={now} onEnd={onEnd} />
          {links[each.id]}
        </section>
      ))}
      <AccessDialog
        heading={action === undefined ? '' : headings[action]}
        isOpen={asking !== undefined}
        onClose={() => {
          setAsking(undefined)
        }}
      >
        <Form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            const why = reason.trim()
            if (asked !== undefined && ready) {
              if (action === 'emergency') onStart(asked, why)
              if (action === 'give') onGive(asked, to, why)
              if (action === 'archive' || action === 'restore')
                onArchive(asked, action === 'archive', why)
            }
            setAsking(undefined)
          }}
        >
          <p className="m-0 text-[14px]">{action === undefined ? null : explained[action]}</p>
          {action === 'give' ? (
            <Select
              value={to === '' ? null : to}
              onChange={(key) => {
                setTo(typeof key === 'string' ? key : '')
              }}
              placeholder={t`Choose a member`}
              isRequired
              className="grid gap-1"
            >
              <Label className="text-[13px] font-semibold">
                <Trans>New owner</Trans>
              </Label>
              <Button className={`${control} flex items-center justify-between gap-2 text-left`}>
                <SelectValue />
                <ChevronDown size={16} aria-hidden />
              </Button>
              <Popover className="min-w-64 rounded-panel border border-line bg-raised p-1 shadow-raise">
                <ListBox className="max-h-64 overflow-auto text-[14px] outline-none">
                  {members
                    .filter((member) => member.id !== asked?.owner.id)
                    .map((member) => (
                      <ListBoxItem
                        key={member.id}
                        id={member.id}
                        textValue={member.name}
                        className={menuItem}
                      >
                        {member.name}
                      </ListBoxItem>
                    ))}
                </ListBox>
              </Popover>
            </Select>
          ) : null}
          <TextField
            value={reason}
            onChange={setReason}
            isRequired
            maxLength={500}
            className="grid gap-1"
          >
            <Label className="text-[13px] font-semibold">
              <Trans>Reason, told to {owner}</Trans>
            </Label>
            <TextArea rows={3} className={textArea} />
          </TextField>
          <div className="flex flex-wrap gap-2">
            <Button
              onPress={() => {
                setAsking(undefined)
              }}
              className={secondary}
            >
              <Trans>Cancel</Trans>
            </Button>
            <Button type="submit" className={danger} isDisabled={!ready}>
              {action === undefined ? null : submits[action]}
            </Button>
          </div>
        </Form>
      </AccessDialog>
    </section>
  )
}

// One emergency access as it lasts: whose collection, the time left, the way in and "End now". The banner above
// every page and the Personal collections page both show it.
export const EmergencyLine = ({
  collection,
  now,
  onEnd,
}: {
  readonly collection: PersonalCollection
  readonly now: Date
  readonly onEnd: (collection: PersonalCollection) => void
}) => {
  const left = minutesLeft(collection.emergency?.endsAt ?? '', now)
  const owner = collection.owner.name
  const name = collection.name
  return (
    <div className="flex flex-wrap items-center gap-3 text-[14px]">
      <ShieldAlert size={18} aria-hidden className="text-danger" />
      <p className="m-0 min-w-0 flex-1">
        <Trans>
          Emergency access to {name}, {owner}’s: read-only,{' '}
          <Plural value={left} one="# minute left" other="# minutes left" />.
        </Trans>
      </p>
      <Link href={collectionHref(collection.id)} className={`inline-flex items-center ${primary}`}>
        <Trans>Open</Trans>
      </Link>
      <Button
        onPress={() => {
          onEnd(collection)
        }}
        className={secondary}
      >
        <Trans>End now</Trans>
      </Button>
    </div>
  )
}

// A collection's links in emergency access (AC-A-18-4): document, date and views, each revocable.
export const EmergencyLinks = ({
  links,
  onRevoke,
}: {
  readonly links: readonly ShareList['shares'][number][]
  readonly onRevoke: (shareId: string) => void
}) => {
  const { t, i18n } = useLingui()
  return (
    <section className="grid gap-2">
      <h2 className="m-0 text-[15px]">
        <Trans>Share links</Trans>
      </h2>
      {links.length === 0 ? (
        <p className="m-0 text-[14px] text-muted">
          <Trans>This collection has no live link.</Trans>
        </p>
      ) : (
        <ul className="m-0 grid list-none gap-2 p-0">
          {links.map((link) => {
            const title = link.documentTitle
            const created = shortDate(link.createdAt, i18n.locale)
            const views = link.views
            return (
              <li
                key={link.id}
                className="flex flex-wrap items-center gap-2 border-b border-line pb-2 text-[14px]"
              >
                <span className="min-w-0 flex-1">
                  <strong>{title}</strong>{' '}
                  <span className="text-muted">
                    <Trans>
                      Created {created} · <Plural value={views} one="# view" other="# views" />
                    </Trans>
                  </span>
                </span>
                <Button
                  onPress={() => {
                    onRevoke(link.id)
                  }}
                  aria-label={t`Revoke the link to ${title}`}
                  className={danger}
                >
                  <Trans>Revoke</Trans>
                </Button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
