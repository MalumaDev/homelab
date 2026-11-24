// The administration's Personal collections page (FR-A-20, FR-A-18): each collection with its owner, name and number
// of members with access, nothing more; opened only through emergency access, its reason asked and its time said;
// while it lasts, the time left, the way in, "End now" and the collection's links in a section of their own, each
// revocable. A view.
import type { PersonalCollection } from '@homelab/contract/admin-emergency'
import type { ShareList } from '@homelab/contract/shares'
import { Plural, Trans, useLingui } from '@lingui/react/macro'
import { ShieldAlert, Lock } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Button, Form, Label, Link, TextArea, TextField } from 'react-aria-components'
import { danger, primary, secondary, tableCell, tableHead, textArea } from '../ui/styles.ts'
import { AccessDialog } from './access/access-dialogs.tsx'
import { inEmergency, minutesLeft } from './admin-personal-data.ts'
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
}

export const AdminPersonal = ({
  collections,
  minutes,
  now,
  onStart,
  onEnd,
  links,
}: AdminPersonalProps) => {
  const { t } = useLingui()
  const [asking, setAsking] = useState<PersonalCollection>()
  const [reason, setReason] = useState('')
  const open = collections.filter((each) => inEmergency(each, now))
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
                <td className={tableCell}>{each.name}</td>
                <td className={tableCell}>{each.owner.name}</td>
                <td className={tableCell}>{each.members}</td>
                <td className={`${tableCell} text-end`}>
                  {inEmergency(each, now) ? (
                    <span className="text-[13px] text-muted">
                      <Trans>In emergency access</Trans>
                    </span>
                  ) : (
                    <Button
                      onPress={() => {
                        setReason('')
                        setAsking(each)
                      }}
                      aria-label={t`Emergency access to ${each.name}`}
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap ${secondary}`}
                    >
                      <ShieldAlert size={16} aria-hidden />
                      <Trans>Emergency access…</Trans>
                    </Button>
                  )}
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
        heading={t`Emergency access to ${asking?.name ?? ''}`}
        isOpen={asking !== undefined}
        onClose={() => {
          setAsking(undefined)
        }}
      >
        <Form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            if (asking !== undefined && reason.trim() !== '') onStart(asking, reason.trim())
            setAsking(undefined)
          }}
        >
          <p className="m-0 text-[14px]">
            <Trans>
              You will read it, and change nothing, for{' '}
              <Plural value={minutes} one="# minute" other="# minutes" />. Its owner is told, with
              the reason; every document you open is audited.
            </Trans>
          </p>
          <TextField
            value={reason}
            onChange={setReason}
            isRequired
            maxLength={500}
            className="grid gap-1"
          >
            <Label className="text-[13px] font-semibold">
              <Trans>Reason, told to {asking?.owner.name ?? ''}</Trans>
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
            <Button type="submit" className={danger} isDisabled={reason.trim() === ''}>
              <Trans>Start emergency access</Trans>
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
