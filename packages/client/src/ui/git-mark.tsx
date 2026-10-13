// A collection kept in a git repository, marked wherever it is listed or open (FR-B-02; the binding's own mark,
// with its repository and last sync, comes with S9, FR-G-17).
import { Trans } from '@lingui/react/macro'
import { GitBranch } from 'lucide-react'

export const GitMark = () => (
  <span className="inline-flex items-center gap-1 rounded-full bg-sunken px-2 py-0.5 text-[12px] text-muted">
    <GitBranch size={12} aria-hidden />
    <Trans>Git</Trans>
  </span>
)
