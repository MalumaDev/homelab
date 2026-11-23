// A bound collection's git mark (FR-G-17), as the agreed prototype draws it: selected, it shows the repository, the
// branch and when changes were last brought in; to whoever may change the binding, also its folder, credential
// (its kind and name, never its value), last push, last call from the git host and last error. Everyone who sees
// it may check for updates now, within FR-G-03's limits: one a minute, the wait told. A view.
import type { Binding } from '@homelab/contract/bindings'
import { Trans, useLingui } from '@lingui/react/macro'
import { GitBranch, LoaderCircle, RotateCw, X } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { Button, Dialog, DialogTrigger, Heading, Popover } from 'react-aria-components'
import { iconButton, secondary } from '../ui/styles.ts'
import { timeAgo } from './notifications-data.ts'

export interface GitBindingProps {
  readonly name: string
  readonly binding: Binding
  readonly now: Date
  // A check running; asked too soon, the seconds left; the last check's outcome.
  readonly checking: boolean
  readonly wait?: number | undefined
  readonly outcome?: 'checked' | 'failed' | undefined
  readonly onCheck: () => void
  // The binding's settings, for whoever may change it.
  readonly onSettings?: (() => void) | undefined
}

const Row = ({ term, children }: { readonly term: ReactNode; readonly children: ReactNode }) => (
  <div className="grid grid-cols-[minmax(7rem,auto)_1fr] gap-2">
    <dt className="text-muted">{term}</dt>
    <dd className="m-0 min-w-0 break-words">{children}</dd>
  </div>
)

export const GitBinding = ({
  name,
  binding,
  now,
  checking,
  wait,
  outcome,
  onCheck,
  onSettings,
}: GitBindingProps) => {
  const { t, i18n } = useLingui()
  const waitId = useId()
  const when = (iso: string | null) => (iso === null ? t`Never` : timeAgo(iso, i18n.locale, now))
  const { details } = binding
  const credential = details?.credential
  return (
    <DialogTrigger>
      <Button
        aria-label={details?.error == null ? t`Git: details` : t`Git: details, needs attention`}
        className={`inline-flex min-h-6 items-center gap-1 rounded-full px-2 py-0.5 text-[12px] outline-none focus-visible:ring-2 focus-visible:ring-accent ${details?.error == null ? 'bg-sunken text-muted hover:text-ink' : 'bg-warning text-ink'}`}
      >
        <GitBranch size={12} aria-hidden />
        <Trans>Git</Trans>
      </Button>
      <Popover
        placement="bottom start"
        className="w-[min(24rem,calc(100vw-32px))] rounded-panel border border-line bg-raised text-ink shadow-raise"
      >
        <Dialog className="outline-none">
          {({ close }) => (
            <>
              <div className="flex items-center justify-between gap-3 border-b border-line px-3 py-2.5">
                <Heading
                  slot="title"
                  className="m-0 flex items-center gap-2 text-[15px] font-semibold"
                >
                  <GitBranch size={16} aria-hidden />
                  {name}
                </Heading>
                <Button aria-label={t`Close`} onPress={close} className={iconButton}>
                  <X size={16} aria-hidden />
                </Button>
              </div>
              <dl className="m-0 grid gap-2 p-3 text-[14px]">
                <Row term={<Trans>Repository</Trans>}>
                  <code>{binding.address}</code>
                </Row>
                <Row term={<Trans>Branch</Trans>}>
                  <code>{binding.branch}</code>
                </Row>
                <Row term={<Trans>Last change brought in</Trans>}>{when(binding.fetchedAt)}</Row>
                {details === null ? null : (
                  <>
                    <Row term={<Trans>Folder</Trans>}>
                      <code>{details.folder}</code>
                    </Row>
                    <Row term={<Trans>Credential</Trans>}>
                      {credential == null ? (
                        <Trans>None: deleted, the binding is stopped</Trans>
                      ) : credential.kind === 'ssh' ? (
                        <Trans>SSH key “{credential.name}”</Trans>
                      ) : (
                        <Trans>HTTPS token “{credential.name}”</Trans>
                      )}
                    </Row>
                    <Row term={<Trans>Last push</Trans>}>{when(details.pushedAt)}</Row>
                    <Row term={<Trans>Last call from the git host</Trans>}>
                      {when(details.calledAt)}
                    </Row>
                    <Row term={<Trans>Last error</Trans>}>
                      {details.error === null ? (
                        <Trans>None</Trans>
                      ) : (
                        <span className="text-danger">{details.error}</span>
                      )}
                    </Row>
                  </>
                )}
              </dl>
              <div className="grid gap-2 border-t border-line p-3">
                {outcome === undefined ? null : (
                  <output
                    className={`m-0 block text-[14px] ${outcome === 'failed' ? 'text-danger' : ''}`}
                  >
                    {outcome === 'failed' ? (
                      <Trans>The repository could not be reached; an administrator sees why.</Trans>
                    ) : (
                      <Trans>Checked just now: whatever changed is brought in and merged.</Trans>
                    )}
                  </output>
                )}
                <div>
                  <Button
                    onPress={onCheck}
                    isDisabled={checking || wait !== undefined}
                    {...(wait === undefined ? {} : { 'aria-describedby': waitId })}
                    className={secondary}
                  >
                    {checking ? (
                      <>
                        <LoaderCircle size={14} aria-hidden className="animate-spin" />
                        <Trans>Checking…</Trans>
                      </>
                    ) : (
                      <>
                        <RotateCw size={14} aria-hidden />
                        <Trans>Check for updates now</Trans>
                      </>
                    )}
                  </Button>
                  {onSettings === undefined ? null : (
                    <Button
                      onPress={() => {
                        close()
                        onSettings()
                      }}
                      className="ml-2 min-h-6 text-[13px] text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <Trans>Binding settings</Trans>
                    </Button>
                  )}
                </div>
                {wait === undefined ? null : (
                  <p id={waitId} className="m-0 text-[13px] text-muted">
                    <Trans>Checked less than a minute ago; you can check again in {wait} s.</Trans>
                  </p>
                )}
                {details === null ? (
                  <p className="m-0 text-[13px] text-muted">
                    <Trans>
                      An administrator also sees the folder, the credential and the last error.
                    </Trans>
                  </p>
                ) : null}
              </div>
            </>
          )}
        </Dialog>
      </Popover>
    </DialogTrigger>
  )
}
