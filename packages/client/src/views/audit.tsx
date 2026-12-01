// The audit as administrators read it (FR-D-11), the first panel of the administration of the agreed
// prototype (its tables, its notice for whoever is not an administrator): every entry newest first with its
// time, who acted (an agent marked, with the member it acts for), what was done, to what, and how it ended;
// filtered by who, agent, action, document and dates; the next page on request; what the filters show
// exported as CSV. A view: it receives the entries and the people found, and reports the filters chosen.
import type { AuditEntry } from '@homelab/contract/audit'
import { Trans, useLingui } from '@lingui/react/macro'
import { Bot, Check, Download, Filter, ShieldAlert, TriangleAlert, X } from 'lucide-react'
import { useId } from 'react'
import {
  Button,
  ComboBox,
  Input,
  Label,
  ListBox,
  ListBoxItem,
  Popover,
  useLocale,
} from 'react-aria-components'
import {
  action,
  control,
  iconButton,
  mutedText,
  quiet,
  tableCell,
  tableHead,
} from '../ui/styles.ts'

// What the filters hold as the page shows them: a member and a document with their names; dates as days.
export interface ShownFilters {
  readonly member?: { readonly id: string; readonly name: string } | undefined
  readonly agent?: string | undefined
  readonly document?: { readonly id: string; readonly title: string } | undefined
  readonly action?: string | undefined
  readonly from?: string | undefined
  readonly to?: string | undefined
}

export interface FoundMember {
  readonly id: string
  readonly name: string
  readonly email: string | null
}

export interface AuditPageProps {
  readonly refused: boolean
  // Nothing while the first page is read.
  readonly entries?: readonly AuditEntry[] | undefined
  readonly hasMore: boolean
  readonly loadingMore: boolean
  readonly onMore: () => void
  readonly filters: ShownFilters
  readonly onFilters: (filters: ShownFilters) => void
  readonly memberQuery: string
  readonly onMemberQuery: (query: string) => void
  readonly membersFound: readonly FoundMember[]
  readonly exportAddress: string
}

// Every action the system audits, as people read it; one not listed yet shows as written.
const useActionLabels = (): Readonly<Record<string, string>> => {
  const { t } = useLingui()
  return {
    'member.sign-in': t`Signed in`,
    'member.sign-out': t`Signed out`,
    'account.create': t`Made a local account`,
    'account.update': t`Changed a local account`,
    'account.disable': t`Disabled a local account`,
    'account.enable': t`Enabled a local account`,
    'account.reset': t`Set a temporary password`,
    'account.password': t`Changed their password`,
    'document.create': t`Created a document`,
    'document.version': t`Saved a version`,
    'document.rename': t`Renamed a document`,
    'document.move': t`Moved a document`,
    'document.archive': t`Archived a document`,
    'document.trash': t`Moved a document to the trash`,
    'document.restore': t`Restored a document`,
    'document.delete': t`Deleted a document`,
    'document.unlock': t`Ended another's lock on a document`,
    'document.permissions': t`Changed a document's permissions`,
    'document.cover': t`Changed a document's cover`,
    'document.export': t`Exported a document`,
    'version.restore': t`Restored a version`,
    'share.create': t`Created a public link`,
    'share.revoke': t`Revoked a public link`,
    'attachment.create': t`Attached a file`,
    'template.create': t`Created a template`,
    'template.delete': t`Deleted a template`,
    'tags.set': t`Changed a document's tags`,
    'tag.colour': t`Changed a tag's colour`,
    'icon.set': t`Changed an icon`,
    'collection.create': t`Created a collection`,
    'collection.rename': t`Renamed a collection`,
    'collection.describe': t`Described a collection`,
    'collection.roles': t`Changed a collection's roles`,
    'collection.export': t`Exported a collection`,
    'collection.import': t`Imported into a collection`,
    'collection.move': t`Moved a collection onto a server`,
    'backup.make': t`Made a backup`,
    'collection.leave': t`Left a collection`,
    'invitation.create': t`Invited someone`,
    'invitation.accept': t`Accepted an invitation`,
    'invitation.decline': t`Declined an invitation`,
    'invitation.withdraw': t`Withdrew an invitation`,
    'settings.set': t`Changed the settings`,
    'audit.read': t`Read the audit`,
    'audit.export': t`Exported the audit`,
  }
}

const Outcome = ({ outcome }: { readonly outcome: string }) =>
  outcome === 'done' ? (
    <span className="inline-flex items-center gap-1 text-[13px]">
      <Check size={14} aria-hidden className="text-success" />
      <Trans>Done</Trans>
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-[13px] text-danger">
      <TriangleAlert size={14} aria-hidden />
      {outcome === 'refused' ? <Trans>Refused</Trans> : <Trans>Failed</Trans>}
    </span>
  )

export const AuditPage = ({
  refused,
  entries,
  hasMore,
  loadingMore,
  onMore,
  filters,
  onFilters,
  memberQuery,
  onMemberQuery,
  membersFound,
  exportAddress,
}: AuditPageProps) => {
  const { t } = useLingui()
  const { locale } = useLocale()
  const labels = useActionLabels()
  const ids = { agent: useId(), action: useId(), from: useId(), to: useId() }
  if (refused)
    return (
      <div className="mx-auto mt-12 grid max-w-md justify-items-center gap-3 text-center">
        <ShieldAlert size={32} aria-hidden className="text-muted" />
        <h1 className="m-0 text-[1.4rem] font-semibold">
          <Trans>This area is for administrators</Trans>
        </h1>
        <p className="m-0 text-muted">
          <Trans>Ask an administrator if you need something changed here.</Trans>
        </p>
      </div>
    )
  const set = (change: ShownFilters) => {
    onFilters({ ...filters, ...change })
  }
  const any = Object.values(filters).some((value) => value !== undefined)
  return (
    <div className="grid max-w-5xl gap-5">
      <h1 className="mb-0">
        <Trans>Administration</Trans>
      </h1>
      <section aria-labelledby="audit-title" className="grid gap-3.5">
        <header className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h2 id="audit-title" className="m-0">
              <Trans>Audit</Trans>
            </h2>
            <p className="m-0 text-muted">
              <Trans>
                Every sign-in and every change: who did it, when, and how it ended. Entries cannot
                be changed.
              </Trans>
            </p>
          </div>
          <a href={exportAddress} download className={action}>
            <Download size={16} aria-hidden />
            <Trans>Export as CSV</Trans>
          </a>
        </header>
        <search
          aria-label={t`Filter the audit`}
          className="flex flex-wrap items-end gap-2.5 text-[14px]"
        >
          {filters.member === undefined ? (
            <ComboBox
              className="grid min-w-44 gap-1"
              inputValue={memberQuery}
              onInputChange={onMemberQuery}
              allowsEmptyCollection={memberQuery.trim() !== ''}
              value={null}
              onChange={(key) => {
                const chosen = membersFound.find((member) => member.id === key)
                if (chosen !== undefined) set({ member: { id: chosen.id, name: chosen.name } })
                onMemberQuery('')
              }}
            >
              <Label className="text-[13px] font-semibold">
                <Trans>Who</Trans>
              </Label>
              <Input className={control} placeholder={t`Any member`} />
              <Popover className="min-w-(--trigger-width) rounded-panel border border-line bg-raised p-1 text-ink shadow-raise">
                <ListBox
                  items={membersFound}
                  className="max-h-64 overflow-auto outline-none"
                  renderEmptyState={() => (
                    <p className="px-2 py-1.5 text-[14px] text-muted">
                      <Trans>No one found.</Trans>
                    </p>
                  )}
                >
                  {(member) => (
                    <ListBoxItem
                      textValue={member.name}
                      className="cursor-pointer rounded-control px-2 py-1.5 outline-none data-[focused]:bg-sunken"
                    >
                      {member.name}
                      {member.email === null ? null : (
                        <span className="ml-2 text-[12px] text-muted">{member.email}</span>
                      )}
                    </ListBoxItem>
                  )}
                </ListBox>
              </Popover>
            </ComboBox>
          ) : null}
          <div className="grid gap-1">
            <label htmlFor={ids.agent} className="text-[13px] font-semibold">
              <Trans>Agent</Trans>
            </label>
            <input
              id={ids.agent}
              value={filters.agent ?? ''}
              onChange={(event) => {
                if (event.target.value === '') set({ agent: undefined })
                else set({ agent: event.target.value })
              }}
              placeholder={t`Any agent`}
              className={`${control} w-40`}
            />
          </div>
          <div className="grid gap-1">
            <label htmlFor={ids.action} className="text-[13px] font-semibold">
              <Trans>Action</Trans>
            </label>
            <select
              id={ids.action}
              value={filters.action ?? ''}
              onChange={(event) => {
                if (event.target.value === '') set({ action: undefined })
                else set({ action: event.target.value })
              }}
              className={control}
            >
              <option value="">{t`Every action`}</option>
              {Object.entries(labels).map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-1">
            <label htmlFor={ids.from} className="text-[13px] font-semibold">
              <Trans>From</Trans>
            </label>
            <input
              id={ids.from}
              type="date"
              value={filters.from ?? ''}
              onChange={(event) => {
                if (event.target.value === '') set({ from: undefined })
                else set({ from: event.target.value })
              }}
              className={control}
            />
          </div>
          <div className="grid gap-1">
            <label htmlFor={ids.to} className="text-[13px] font-semibold">
              <Trans>To</Trans>
            </label>
            <input
              id={ids.to}
              type="date"
              value={filters.to ?? ''}
              onChange={(event) => {
                if (event.target.value === '') set({ to: undefined })
                else set({ to: event.target.value })
              }}
              className={control}
            />
          </div>
        </search>
        {any ? (
          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            {filters.member === undefined ? null : (
              <span className="inline-flex items-center gap-1 rounded-full bg-selection py-0.5 ps-2.5 pe-1">
                {t`Who: ${filters.member.name}`}
                <Button
                  aria-label={t`Remove the filter on ${filters.member.name}`}
                  onPress={() => {
                    set({ member: undefined })
                  }}
                  className={iconButton}
                >
                  <X size={14} aria-hidden />
                </Button>
              </span>
            )}
            {filters.document === undefined ? null : (
              <span className="inline-flex items-center gap-1 rounded-full bg-selection py-0.5 ps-2.5 pe-1">
                {t`Document: ${filters.document.title}`}
                <Button
                  aria-label={t`Remove the filter on ${filters.document.title}`}
                  onPress={() => {
                    set({ document: undefined })
                  }}
                  className={iconButton}
                >
                  <X size={14} aria-hidden />
                </Button>
              </span>
            )}
            <Button
              onPress={() => {
                onFilters({})
              }}
              className={quiet}
            >
              <Trans>Clear filters</Trans>
            </Button>
          </div>
        ) : null}
        {entries === undefined ? (
          <output className="text-muted">
            <Trans>Loading…</Trans>
          </output>
        ) : entries.length === 0 ? (
          <p className="m-0 text-muted">
            {any ? <Trans>No entries match these filters.</Trans> : <Trans>No entries yet.</Trans>}
          </p>
        ) : (
          <section
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrolled sideways at phone width, so reachable by keyboard (WCAG 2.1.1, axe's scrollable-region-focusable), as the prototype's tables are
            tabIndex={0}
            aria-label={t`Audit entries`}
            className="overflow-x-auto rounded-panel border border-line bg-raised"
          >
            <table className="w-full border-collapse text-[14px]">
              <thead>
                <tr>
                  <th scope="col" className={tableHead}>
                    <Trans>When</Trans>
                  </th>
                  <th scope="col" className={tableHead}>
                    <Trans>Who</Trans>
                  </th>
                  <th scope="col" className={tableHead}>
                    <Trans>Action</Trans>
                  </th>
                  <th scope="col" className={tableHead}>
                    <Trans>Target</Trans>
                  </th>
                  <th scope="col" className={tableHead}>
                    <Trans>Outcome</Trans>
                  </th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id} className="last:[&>td]:border-b-0">
                    <td className={`${tableCell} whitespace-nowrap`}>
                      {new Date(entry.at).toLocaleString(locale)}
                    </td>
                    <td className={tableCell}>
                      <span className="whitespace-nowrap">
                        {/* A scheduled backup is the system's own (NFR-031). */}
                        {entry.actor.id === 'system' ? t`The system` : entry.actor.name}
                      </span>
                      {entry.agent === null ? null : (
                        <span className="flex items-center gap-1 text-[12px] text-muted">
                          <Bot size={12} aria-hidden />
                          {t`through agent ${entry.agent}`}
                        </span>
                      )}
                    </td>
                    <td className={tableCell}>{labels[entry.action] ?? entry.action}</td>
                    <td className={tableCell}>
                      {entry.target.kind === 'document' && entry.target.title !== null ? (
                        <span className="inline-flex items-center gap-1">
                          <span>{entry.target.title}</span>
                          <Button
                            aria-label={t`Only entries about ${entry.target.title}`}
                            onPress={() => {
                              set({
                                document: { id: entry.target.id, title: entry.target.title ?? '' },
                              })
                            }}
                            className={iconButton}
                          >
                            <Filter size={14} aria-hidden />
                          </Button>
                        </span>
                      ) : entry.target.kind === 'backup' ? (
                        // A backup is named by its directory, which stays where the operator keeps it.
                        <span className="whitespace-nowrap">{entry.target.id}</span>
                      ) : (
                        <span className={entry.target.title === null ? mutedText : undefined}>
                          {entry.target.title ?? t`(gone)`}
                        </span>
                      )}
                    </td>
                    <td className={tableCell}>
                      <Outcome outcome={entry.outcome} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
        {hasMore ? (
          <div>
            <Button onPress={onMore} isDisabled={loadingMore} className={action}>
              {loadingMore ? <Trans>Loading…</Trans> : <Trans>Show older entries</Trans>}
            </Button>
          </div>
        ) : null}
      </section>
    </div>
  )
}
