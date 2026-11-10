// The documents linking to one, in its rail beside the outline and the comments, each by its icon and title
// (FR-F-14; owner, 2026-11-09): only those the member may read, as the server gives them. A view.
import type { HomeDocument } from '@homelab/contract/home'
import { Trans, useLingui } from '@lingui/react/macro'
import { X } from 'lucide-react'
import { Button, Link } from 'react-aria-components'
import { ItemIcon } from '../ui/item-icon.tsx'
import { iconButton, outlineHeading, railHead, railPanel } from '../ui/styles.ts'
import { documentHref } from './sharing-data.ts'

interface LinkedFromRailProps {
  readonly documents: readonly HomeDocument[]
  readonly onClose: () => void
}

export const LinkedFromRail = ({ documents, onClose }: LinkedFromRailProps) => {
  const { t } = useLingui()
  return (
    <aside aria-labelledby="linked-from-title" className={railPanel}>
      <div className={railHead}>
        <h2 id="linked-from-title" className="m-0 text-[14px] font-semibold">
          <Trans>Linked from</Trans>
        </h2>
        <Button aria-label={t`Close panel`} onPress={onClose} className={iconButton}>
          <X size={16} aria-hidden />
        </Button>
      </div>
      {documents.length === 0 ? (
        <p className="m-0 p-3 text-[14px] text-muted">
          <Trans>No document links to this one yet.</Trans>
        </p>
      ) : (
        <ul className="m-0 grid list-none content-start gap-0.5 overflow-y-auto p-1">
          {documents.map((document) => (
            <li key={document.id}>
              <Link
                href={documentHref(document.id)}
                className={`${outlineHeading(false)} flex items-center gap-2 no-underline`}
              >
                <span aria-hidden>
                  <ItemIcon icon={document.icon} folder={false} size={14} />
                </span>
                <span className="truncate">{document.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </aside>
  )
}
