// A document's history, as the agreed prototype shows it (FR-D-03 to FR-D-05): its versions newest first with
// their number, authors and date, an agent marked as such; two of them compared, the words added and removed
// and a block added or removed whole; and, for an editor, a version restored after a question. A view: it
// receives the versions and the difference, and reports what the member chooses.
import type { VersionSummary } from '@homelab/contract/history'
import type { BlockChange } from '@homelab/editor-schema/diff'
import { Trans, useLingui } from '@lingui/react/macro'
import { Check, RotateCcw, TriangleAlert, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import {
  Button,
  Dialog,
  Heading,
  Modal,
  ModalOverlay,
  RadioButton,
  RadioField,
  RadioGroup,
} from 'react-aria-components'
import { control, iconButton, primary, secondary } from '../ui/styles.ts'
import { drawn, versionTime } from './history-data.ts'

export interface HistoryProps {
  readonly title: string
  readonly isOpen: boolean
  readonly onClose: () => void
  // Newest first.
  readonly versions: readonly VersionSummary[]
  // The two versions compared, by their numbers.
  readonly from: number
  readonly to: number
  readonly onCompare: (from: number, to: number) => void
  // Nothing while the two versions are read.
  readonly changes?: readonly BlockChange[] | undefined
  readonly editable: boolean
  readonly restoring: boolean
  readonly failed: boolean
  readonly restored?: { readonly from: number; readonly as: number } | undefined
  readonly onRestore: (number: number) => void
}

// The blocks of the difference, their words marked as added or removed.
const Difference = ({ changes }: { readonly changes: readonly BlockChange[] }) => (
  <>
    {changes.map((block, at) => (
      <p key={at} className={`m-0 ${drawn(block)}`}>
        {block.words.map((part, index) =>
          part.change === 'added' ? (
            <ins key={index} className="bg-success/15 underline decoration-2">
              {part.text}
            </ins>
          ) : part.change === 'removed' ? (
            <del key={index} className="bg-danger/15">
              {part.text}
            </del>
          ) : (
            <span key={index}>{part.text}</span>
          ),
        )}
      </p>
    ))}
  </>
)

export const HistoryDialog = ({
  title,
  isOpen,
  onClose,
  versions,
  from,
  to,
  onCompare,
  changes,
  editable,
  restoring,
  failed,
  restored,
  onRestore,
}: HistoryProps) => {
  const { t, i18n } = useLingui()
  // The version a restore was asked for: another one chosen since, the question is gone.
  const [askedFor, setAskedFor] = useState<number>()
  const asking = askedFor === from
  const confirm = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (asking) confirm.current?.focus()
  }, [asking])
  // The question's button gone once a restore is done, focus stays in the dialog, on what was done.
  const done = useRef<HTMLOutputElement>(null)
  useEffect(() => {
    if (restored !== undefined) done.current?.focus()
  }, [restored])
  const current = versions[0]?.number
  const label = (number: number) => (number === current ? t`Current (${number})` : String(number))
  const who = (version: VersionSummary) =>
    version.outside ??
    version.authors
      .map(({ name, agent }) => (agent === null ? name : t`${name} (agent)`))
      .join(', ')
  const next = (current ?? 0) + 1
  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      isDismissable
      className="fixed inset-0 z-30 grid place-items-center bg-ink/30 p-4"
    >
      <Modal className="w-full max-w-5xl rounded-panel border border-line bg-raised text-ink shadow-dialog">
        <Dialog className="grid max-h-[80vh] min-h-[26rem] grid-cols-1 grid-rows-[auto_auto_minmax(0,1fr)] outline-none min-[900px]:grid-cols-[17rem_minmax(0,1fr)] min-[900px]:grid-rows-[auto_minmax(0,1fr)]">
          <div className="col-span-full flex items-center justify-between gap-2 border-b border-line px-4 py-3">
            <Heading slot="title" className="m-0 text-[1.05rem] font-semibold">
              {t`History: ${title}`}
            </Heading>
            <Button aria-label={t`Close`} onPress={onClose} className={iconButton}>
              <X size={16} aria-hidden />
            </Button>
          </div>
          {versions.length === 0 ? (
            <p className="col-span-full m-0 p-4 text-muted">
              <Trans>No versions yet: the first is recorded once the document is changed.</Trans>
            </p>
          ) : (
            <>
              <RadioGroup
                aria-label={t`Versions`}
                value={String(from)}
                onChange={(value) => {
                  onCompare(Number(value), current ?? Number(value))
                }}
                className="max-h-48 overflow-y-auto border-b border-line p-1.5 min-[900px]:max-h-none min-[900px]:border-b-0 min-[900px]:border-e"
              >
                {versions.map((version) => (
                  <RadioField key={version.id} value={String(version.number)} className="flex">
                    <RadioButton className="group grid flex-1 cursor-pointer grid-cols-[auto_1fr] gap-x-2 rounded-control p-2 text-[14px] outline-none data-focus-visible:ring-2 data-focus-visible:ring-accent data-selected:bg-selection">
                      <span
                        aria-hidden
                        className="row-span-2 mt-1 grid size-4 place-items-center rounded-full border border-control"
                      >
                        <span className="size-2 rounded-full group-data-selected:bg-accent" />
                      </span>
                      <span>
                        {label(version.number)} · {who(version)}
                      </span>
                      <small className="text-[12px] text-muted">
                        {versionTime(version.createdAt, i18n.locale)}
                        {version.restoredFrom === null
                          ? null
                          : ` · ${t`restored from version ${version.restoredFrom}`}`}
                      </small>
                    </RadioButton>
                  </RadioField>
                ))}
              </RadioGroup>
              {versions.length === 1 ? (
                <p className="m-0 p-4 text-muted">
                  <Trans>
                    This is the first version: there is nothing earlier to compare it with. The next
                    change is recorded as version 2.
                  </Trans>
                </p>
              ) : (
                <div className="flex min-w-0 flex-col">
                  <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5 text-[14px]">
                    <label htmlFor="history-from">
                      <Trans>Compare</Trans>
                    </label>
                    <select
                      id="history-from"
                      value={from}
                      onChange={(event) => {
                        onCompare(Number(event.target.value), to)
                      }}
                      className={control}
                    >
                      {versions.map((version) => (
                        <option key={version.id} value={version.number}>
                          {label(version.number)}
                        </option>
                      ))}
                    </select>
                    <label htmlFor="history-to">
                      <Trans>with</Trans>
                    </label>
                    <select
                      id="history-to"
                      value={to}
                      onChange={(event) => {
                        onCompare(from, Number(event.target.value))
                      }}
                      className={control}
                    >
                      {versions.map((version) => (
                        <option key={version.id} value={version.number}>
                          {label(version.number)}
                        </option>
                      ))}
                    </select>
                    <span className="flex-1" />
                    {editable && from !== current ? (
                      <Button
                        onPress={() => {
                          setAskedFor(from)
                        }}
                        isDisabled={restoring}
                        className={secondary}
                      >
                        <RotateCcw size={16} aria-hidden />
                        {t`Restore version ${from}`}
                      </Button>
                    ) : null}
                  </div>
                  {asking ? (
                    <div
                      role="alert"
                      className="mx-4 mt-3 flex gap-3 rounded-panel bg-warning p-3 text-[14px]"
                    >
                      <TriangleAlert size={18} aria-hidden className="mt-0.5 shrink-0" />
                      <div className="grid gap-2">
                        <span>
                          {t`Restore version ${from}? It is recorded as version ${next}; every later version stays in the history.`}
                        </span>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            onPress={() => {
                              setAskedFor(undefined)
                            }}
                            className={secondary}
                          >
                            <Trans>Cancel</Trans>
                          </Button>
                          <Button
                            ref={confirm}
                            onPress={() => {
                              setAskedFor(undefined)
                              onRestore(from)
                            }}
                            className={primary}
                          >
                            <Trans>Restore</Trans>
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : null}
                  {failed ? (
                    <div
                      role="alert"
                      className="mx-4 mt-3 flex gap-3 rounded-panel bg-danger/10 p-3 text-[14px]"
                    >
                      <TriangleAlert
                        size={18}
                        aria-hidden
                        className="mt-0.5 shrink-0 text-danger"
                      />
                      <Trans>The version could not be restored. Try again.</Trans>
                    </div>
                  ) : null}
                  {restored === undefined ? null : (
                    <output
                      ref={done}
                      tabIndex={-1}
                      className="mx-4 mt-3 flex gap-3 rounded-panel bg-success/10 p-3 text-[14px] outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <Check size={18} aria-hidden className="mt-0.5 shrink-0 text-success" />
                      {t`Version ${restored.from} restored as version ${restored.as}.`}
                    </output>
                  )}
                  {editable ? null : (
                    <p className="mx-4 mt-2.5 mb-0 text-[13px] text-muted">
                      <Trans>Only editors restore a version.</Trans>
                    </p>
                  )}
                  <p className="m-0 flex gap-3 px-4 pt-2 text-[12px] text-muted">
                    <ins className="bg-success/15 text-ink underline decoration-2">
                      <Trans>Added</Trans>
                    </ins>
                    <del className="bg-danger/15 text-ink">
                      <Trans>Removed</Trans>
                    </del>
                  </p>
                  <section
                    aria-label={t`Version ${from} compared with ${to}`}
                    className="grid content-start gap-2.5 overflow-y-auto px-4 py-3.5 text-[15px] leading-relaxed"
                  >
                    {changes === undefined ? (
                      <output className="m-0 text-muted">
                        <Trans>Loading…</Trans>
                      </output>
                    ) : (
                      <Difference changes={changes} />
                    )}
                  </section>
                </div>
              )}
            </>
          )}
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
