// Under a document's title, quietly: who changed it last and when, people and agents told apart (CON-009,
// FR-D-01), and, in a git collection, that its text is markdown in the team's repository (the critique of
// 2026-12-01: the page shows who writes it and who owns it). A view.
import type { VersionSummary } from '@homelab/contract/history'
import { Trans, useLingui } from '@lingui/react/macro'
import { GitBranch } from 'lucide-react'
import { timeAgo } from './notifications-data.ts'

export interface BylineProps {
  // The newest version recorded, none before the first change.
  readonly last?: VersionSummary
  // Its file is markdown in a repository (FR-C-01).
  readonly git: boolean
  readonly now: Date
}

export const Byline = ({ last, git, now }: BylineProps) => {
  const { t, i18n } = useLingui()
  if (last === undefined && !git) return null
  const who =
    last === undefined
      ? ''
      : (last.outside ??
        last.authors
          .map(({ name, agent }) => (agent === null ? name : t`${name} (agent)`))
          .join(', '))
  const when = last === undefined ? '' : timeAgo(last.createdAt, i18n.locale, now)
  return (
    <p className="mt-0 mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted print:hidden">
      {last === undefined ? null : who === '' ? (
        <span>
          <Trans>Edited {when}</Trans>
        </span>
      ) : (
        <span>
          <Trans>
            Edited {when} by {who}
          </Trans>
        </span>
      )}
      {git ? (
        <span className="inline-flex items-center gap-1">
          <GitBranch size={13} aria-hidden />
          <Trans>Markdown in git</Trans>
        </span>
      ) : null}
    </p>
  )
}
