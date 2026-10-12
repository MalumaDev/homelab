// A document's public link, the links a member may see, and what a link shows without a session, as in the
// agreed prototype (FR-A-15 to FR-A-18). Views: each receives what is there and reports what the member does.
import { plural } from '@lingui/core/macro'
import type { ShareLink, ShareList } from '@homelab/contract/shares'
import { Trans, useLingui } from '@lingui/react/macro'
import { Copy, Globe, Trash2, Unlink } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button, Input, Label, Link, TextField } from 'react-aria-components'
import { ErrorNotice } from '../ui/feedback.tsx'
import { action, danger, secondary } from '../ui/styles.ts'
import { documentHref, linkAddress, shortDate } from './sharing-data.ts'
import { EmojiText } from '../ui/emoji-text.tsx'

// Asked before a link stops working: in red, trigger and confirmation alike (decision-17).
const RevokeConfirm = ({
  onCancel,
  onRevoke,
}: {
  readonly onCancel: () => void
  readonly onRevoke: () => void
}) => (
  <div
    role="alert"
    className="grid gap-2 rounded-control border border-danger bg-raised p-3 text-[14px]"
  >
    <p>
      <Trans>
        Revoke the link? It stops working at once, and whoever opens it is told the share no longer
        exists.
      </Trans>
    </p>
    <div className="flex flex-wrap justify-end gap-2">
      <Button onPress={onCancel} className={secondary}>
        <Trans>Cancel</Trans>
      </Button>
      <Button onPress={onRevoke} className={danger}>
        <Trans>Revoke link</Trans>
      </Button>
    </div>
  </div>
)

interface PublicLinkPanelProps {
  readonly link?: ShareLink
  readonly origin: string
  readonly onCreate: () => void
  readonly onCopy: (url: string) => void
  readonly onRevoke: () => void
  readonly error?: unknown
}

export const PublicLinkPanel = ({
  link,
  origin,
  onCreate,
  onCopy,
  onRevoke,
  error,
}: PublicLinkPanelProps) => {
  const { i18n } = useLingui()
  const [asking, setAsking] = useState(false)
  const url = link === undefined ? '' : linkAddress(origin, link.token)
  const created = link === undefined ? '' : shortDate(link.createdAt, i18n.locale)
  const views = link?.views ?? 0
  // The button pressed is replaced when the link is made or revoked, so the focus goes to what comes next
  // (NFR-020); not when the panel first shows.
  const copy = useRef<HTMLButtonElement>(null)
  const create = useRef<HTMLButtonElement>(null)
  const had = useRef(link !== undefined)
  useEffect(() => {
    const has = link !== undefined
    if (has === had.current) return
    had.current = has
    ;(has ? copy : create).current?.focus()
  }, [link])
  return (
    <section className="grid gap-3">
      <p className="text-[14px] text-muted">
        <Trans>
          Anyone with the link reads this document, without signing in: not its children, comments
          or history.
        </Trans>
      </p>
      {link === undefined ? (
        <div>
          <Button ref={create} onPress={onCreate} className={action}>
            <Globe size={16} aria-hidden />
            <Trans>Create public link</Trans>
          </Button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-2">
            <TextField value={url} isReadOnly className="grid min-w-0 flex-1 gap-1">
              <Label className="text-[13px] font-semibold">
                <Trans>Public link address</Trans>
              </Label>
              <Input className="min-h-8 rounded-control border border-control bg-sunken px-2 font-mono text-[13px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent" />
            </TextField>
            <Button
              ref={copy}
              onPress={() => {
                onCopy(url)
              }}
              className={action}
            >
              <Copy size={16} aria-hidden />
              <Trans>Copy</Trans>
            </Button>
          </div>
          <p className="text-[13px] text-muted">
            <Trans>
              Created {created} · {plural(views, { one: '# view', other: '# views' })}
            </Trans>
          </p>
          {asking ? (
            <RevokeConfirm
              onCancel={() => {
                setAsking(false)
              }}
              onRevoke={() => {
                setAsking(false)
                onRevoke()
              }}
            />
          ) : (
            <div>
              <Button
                onPress={() => {
                  setAsking(true)
                }}
                className={`inline-flex items-center gap-1.5 ${danger}`}
              >
                <Trash2 size={16} aria-hidden />
                <Trans>Revoke link</Trans>
              </Button>
            </div>
          )}
        </>
      )}
      {error === undefined ? null : <ErrorNotice error={error} />}
    </section>
  )
}

interface LinksPageProps {
  readonly links: readonly Readonly<ShareList['shares'][number]>[]
  readonly onRevoke: (id: string) => void
}

// The links a member may see (FR-A-18), each with its document, date and views.
export const LinksPage = ({ links, onRevoke }: LinksPageProps) => {
  const { t, i18n } = useLingui()
  const [asking, setAsking] = useState<string | null>(null)
  return (
    <section className="grid gap-4">
      <div>
        <h1>
          <Trans>Your public links</Trans>
        </h1>
        <p className="text-[14px] text-muted">
          <Trans>The public links you may see. Revoking one stops it at once.</Trans>
        </p>
      </div>
      {links.length === 0 ? (
        <p className="text-muted">
          <Trans>You have not created any public link.</Trans>
        </p>
      ) : (
        <ul
          aria-label={t`Your public links`}
          className="grid divide-y divide-line rounded-panel border border-line"
        >
          {links.map((link) => {
            const title = link.documentTitle
            const created = shortDate(link.createdAt, i18n.locale)
            const views = link.views
            return (
              <li key={link.id} className="grid gap-2 px-3 py-2">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <Link
                    href={documentHref(link.documentId)}
                    className="font-semibold hover:underline"
                  >
                    <EmojiText text={title} />
                  </Link>
                  <span className="text-[13px] text-muted tabular-nums">
                    <Trans>
                      Created {created} · {plural(views, { one: '# view', other: '# views' })}
                    </Trans>
                  </span>
                </div>
                {asking === link.id ? (
                  <RevokeConfirm
                    onCancel={() => {
                      setAsking(null)
                    }}
                    onRevoke={() => {
                      setAsking(null)
                      onRevoke(link.id)
                    }}
                  />
                ) : (
                  <div>
                    <Button
                      aria-label={t`Revoke the link to ${title}`}
                      onPress={() => {
                        setAsking(link.id)
                      }}
                      className={danger}
                    >
                      <Trans>Revoke</Trans>
                    </Button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

// What anyone with the link reads, without signing in: the title and the content, nothing else (FR-A-16). The
// content comes drawn from the document's JSON (FR-B-24), by the route.
export const PublicDocument = ({
  title,
  empty,
  children,
}: {
  readonly title: string
  readonly empty: boolean
  readonly children?: ReactNode
}) => (
  <article className="mx-auto grid max-w-[72ch] gap-4 p-6">
    <p className="flex items-center gap-2 border-b border-line pb-3 text-[13px] text-muted">
      <Globe size={16} aria-hidden />
      <Trans>Shared with you to read, without signing in</Trans>
    </p>
    <h1>
      <EmojiText text={title} />
    </h1>
    {empty ? (
      <p className="text-muted">
        <Trans>This document is empty.</Trans>
      </p>
    ) : (
      children
    )}
    <footer className="border-t border-line pt-3 text-[13px] text-muted">
      <Trans>Only this document is shared.</Trans>
    </footer>
  </article>
)

// A revoked or unknown link (FR-A-17).
export const ShareGone = () => (
  <section className="mx-auto grid max-w-md justify-items-center gap-2 p-10 text-center">
    <Unlink size={32} aria-hidden className="text-muted" />
    <h1>
      <Trans>This link no longer works</Trans>
    </h1>
    <p className="text-muted">
      <Trans>The share was revoked, or the document was deleted.</Trans>
    </p>
  </section>
)
