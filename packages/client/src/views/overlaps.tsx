// A change from outside a git collection that touched words a member also changed (FR-C-06; decision-25 point
// 11): the notice over the document, and the merge editor beside the text, which blocks nothing. Views: each
// receives the overlap and reports what the member chooses.
import { wordChanges } from '@homelab/editor-schema/merge'
import type { JSONContent } from '@tiptap/core'
import { Trans, useLingui } from '@lingui/react/macro'
import { TriangleAlert, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from 'react-aria-components'
import { group, iconButton, primary, secondary } from '../ui/styles.ts'
import { overlapChoices, type OverlapChoice } from './editor/overlap.ts'

export const OverlapNotice = ({
  count,
  onResolve,
}: {
  readonly count: number
  readonly onResolve: () => void
}) => (
  <div
    role="alert"
    className="my-3 flex gap-3 rounded-panel bg-warning p-3 text-[14px] print:hidden"
  >
    <TriangleAlert size={18} aria-hidden className="mt-0.5 shrink-0" />
    <div className="grid flex-1 gap-2">
      <p>
        {count === 1 ? (
          <Trans>
            A paragraph you changed was also changed outside homelab. Both versions are kept in the
            text, one after the other.
          </Trans>
        ) : (
          <Trans>
            {count} paragraphs you changed were also changed outside homelab. Both versions are kept
            in the text, one after the other.
          </Trans>
        )}
      </p>
      <div>
        <Button onPress={onResolve} className={secondary}>
          <Trans>Resolve</Trans>
        </Button>
      </div>
    </div>
  </div>
)

// Some blocks' words, those changed from before marked as added or removed.
const Words = ({
  before,
  after,
}: {
  readonly before: readonly JSONContent[]
  readonly after: readonly JSONContent[]
}) => (
  <p className="m-0 leading-relaxed">
    {wordChanges(before, after).map((part, at) =>
      part.change === 'added' ? (
        <ins key={at} className="bg-success/15 underline decoration-2">
          {part.text}
        </ins>
      ) : part.change === 'removed' ? (
        <del key={at} className="bg-danger/15">
          {part.text}
        </del>
      ) : (
        <span key={at}>{part.text}</span>
      ),
    )}
  </p>
)

const Version = ({ label, children }: { readonly label: string; readonly children: ReactNode }) => (
  <fieldset className={`${group} grid gap-1`}>
    <legend className="mb-1 p-0 text-[12px] font-semibold uppercase tracking-wide text-muted">
      {label}
    </legend>
    {children}
  </fieldset>
)

// What the merge editor shows of an overlap.
export interface ShownOverlap {
  readonly base: readonly JSONContent[]
  readonly ours: readonly JSONContent[]
  readonly theirs: readonly JSONContent[]
}

export const MergePanel = ({
  overlap,
  onChoose,
  onClose,
}: {
  readonly overlap: ShownOverlap
  readonly onChoose: (choice: OverlapChoice) => void
  readonly onClose: () => void
}) => {
  const { t } = useLingui()
  const names: Readonly<Record<OverlapChoice, string>> = {
    ours: t`Keep yours`,
    theirs: t`Keep theirs`,
    both: t`Keep both`,
    'by-hand': t`Edit in the text`,
  }
  return (
    <section
      aria-label={t`Resolve the overlap`}
      className="grid content-start gap-3 rounded-panel border border-line bg-raised p-4 text-[15px] shadow-raise print:hidden"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="m-0 text-[16px] font-semibold">
          <Trans>Resolve the overlap</Trans>
        </h2>
        <Button aria-label={t`Close`} onPress={onClose} className={iconButton}>
          <X size={16} aria-hidden />
        </Button>
      </div>
      <Version label={t`Before`}>
        <Words before={overlap.base} after={overlap.base} />
      </Version>
      <Version label={t`Changed outside`}>
        <Words before={overlap.base} after={overlap.theirs} />
      </Version>
      <Version label={t`Yours`}>
        <Words before={overlap.base} after={overlap.ours} />
      </Version>
      <p className="m-0 flex gap-3 text-[12px] text-ink">
        <ins className="bg-success/15 underline decoration-2">
          <Trans>Added</Trans>
        </ins>
        <del className="bg-danger/15">
          <Trans>Removed</Trans>
        </del>
      </p>
      <div className="flex flex-wrap gap-2">
        {overlapChoices.map((choice, at) => (
          <Button
            key={choice}
            onPress={() => {
              onChoose(choice)
            }}
            className={at === 0 ? primary : secondary}
          >
            {names[choice]}
          </Button>
        ))}
      </div>
    </section>
  )
}
