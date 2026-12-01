// The bar above a document, as in the agreed prototype: whether what was typed is saved (FR-C-05), whether
// the member may no longer write (FR-C-12), and who else is here, agents marked as such (FR-C-04); in a git
// collection, a check for changes made outside now (FR-C-06, decision-25 point 9); the comments rail opened
// and closed, with how many open threads there are (FR-E-01); the outline's, beside it (FR-F-07); the find bar's
// before them (FR-F-09); the documents linking to this one, with how many, between the outline and the comments
// (FR-F-14). A view.
import { Trans, useLingui } from '@lingui/react/macro'
import {
  Bot,
  Check,
  CloudOff,
  Link2,
  Lock,
  ListTree,
  LoaderCircle,
  MessageSquare,
  RefreshCw,
  Search,
  TriangleAlert,
} from 'lucide-react'
import { Button, ToggleButton } from 'react-aria-components'
import { initials } from '../comments-data.ts'
import { PersonName } from '../person-card.tsx'
import { quiet } from '../../ui/styles.ts'
import type { ReactNode } from 'react'

export type SaveStatus =
  'opening' | 'saved' | 'saving' | 'offline' | 'read-only' | 'no-longer-editable'

export interface Other {
  // The connection's own number (its Yjs client), the same person being here twice in two tabs.
  readonly id: number
  // Their member, as the server says, for their card (FR-E-15).
  readonly memberId: string
  readonly name: string
  readonly agent: boolean
}

interface DocBarProps {
  readonly status: SaveStatus
  readonly others: readonly Other[]
  readonly check?: { readonly onCheck: () => void; readonly checking: boolean }
  readonly comments?: {
    readonly count: number
    readonly open: boolean
    readonly onToggle: (open: boolean) => void
  }
  readonly outline?: { readonly open: boolean; readonly onToggle: (open: boolean) => void }
  readonly find?: { readonly open: boolean; readonly onToggle: (open: boolean) => void }
  readonly linked?: {
    readonly count: number
    readonly open: boolean
    readonly onToggle: (open: boolean) => void
  }
}

export const DocBar = ({ status, others, check, comments, outline, find, linked }: DocBarProps) => {
  const { t } = useLingui()
  const said: Readonly<Record<SaveStatus, ReactNode>> = {
    opening: (
      <>
        <LoaderCircle size={14} aria-hidden />
        <Trans>Opening…</Trans>
      </>
    ),
    saved: (
      <>
        <Check size={14} aria-hidden className="text-success" />
        <Trans>Saved</Trans>
      </>
    ),
    saving: (
      <>
        <LoaderCircle size={14} aria-hidden />
        <Trans>Saving…</Trans>
      </>
    ),
    offline: (
      <>
        <CloudOff size={14} aria-hidden />
        <Trans>Offline: reconnecting…</Trans>
      </>
    ),
    'read-only': (
      <>
        <Lock size={14} aria-hidden />
        <Trans>Read-only</Trans>
      </>
    ),
    'no-longer-editable': (
      <>
        <TriangleAlert size={14} aria-hidden className="text-danger" />
        <Trans>You can no longer edit this document: what you typed since was not saved.</Trans>
      </>
    ),
  }
  const names = others.map(({ name, agent }) => (agent ? t`${name} (agent)` : name)).join(', ')
  return (
    <div className="mb-3 flex min-h-8 flex-wrap items-center gap-3 text-[13px] text-muted print:hidden">
      <output aria-live="polite" className="inline-flex items-center gap-1.5">
        {said[status]}
      </output>
      {others.length === 0 ? null : (
        <span className="inline-flex items-center gap-2">
          <span className="flex gap-0.5">
            {others.slice(0, 3).map((other) => (
              <PersonName
                key={other.id}
                memberId={other.memberId}
                name={other.name}
                agent={other.agent ? other.name : undefined}
                className="grid size-6 place-items-center rounded-full border-2 border-bg bg-selection text-[10px] font-semibold text-ink"
              >
                <span aria-hidden>{other.agent ? <Bot size={12} /> : initials(other.name)}</span>
              </PersonName>
            ))}
          </span>
          <span>
            <Trans>Also here: {names}</Trans>
          </span>
        </span>
      )}
      {check === undefined ? null : (
        <Button onPress={check.onCheck} isDisabled={check.checking} className={`${quiet} ms-auto`}>
          <RefreshCw size={14} aria-hidden />
          {check.checking ? <Trans>Checking…</Trans> : <Trans>Check for updates now</Trans>}
        </Button>
      )}
      {find === undefined ? null : (
        <ToggleButton
          isSelected={find.open}
          onChange={find.onToggle}
          className={`${quiet} aria-pressed:bg-selection aria-pressed:text-ink ${check === undefined ? 'ms-auto' : ''}`}
        >
          <Search size={14} aria-hidden />
          <Trans>Find</Trans>
        </ToggleButton>
      )}
      {outline === undefined ? null : (
        <ToggleButton
          isSelected={outline.open}
          onChange={outline.onToggle}
          className={`${quiet} aria-pressed:bg-selection aria-pressed:text-ink ${check === undefined && find === undefined ? 'ms-auto' : ''}`}
        >
          <ListTree size={14} aria-hidden />
          <Trans>Outline</Trans>
        </ToggleButton>
      )}
      {linked === undefined ? null : (
        <ToggleButton
          isSelected={linked.open}
          onChange={linked.onToggle}
          className={`${quiet} aria-pressed:bg-selection aria-pressed:text-ink ${check === undefined && outline === undefined && find === undefined ? 'ms-auto' : ''}`}
        >
          <Link2 size={14} aria-hidden />
          {/* The count only once there is one: "Linked from 0" read as a counter, not a place to go. */}
          {linked.count > 0 ? (
            <Trans>Linked from {linked.count}</Trans>
          ) : (
            <Trans>Linked from</Trans>
          )}
        </ToggleButton>
      )}
      {comments === undefined ? null : (
        <ToggleButton
          isSelected={comments.open}
          onChange={comments.onToggle}
          className={`${quiet} aria-pressed:bg-selection aria-pressed:text-ink ${check === undefined && outline === undefined && find === undefined && linked === undefined ? 'ms-auto' : ''}`}
        >
          <MessageSquare size={14} aria-hidden />
          {comments.count > 0 ? <Trans>Comments {comments.count}</Trans> : <Trans>Comments</Trans>}
        </ToggleButton>
      )}
    </div>
  )
}
