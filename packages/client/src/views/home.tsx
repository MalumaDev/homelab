// The home, as in the agreed prototype (FR-E-12 to FR-E-14): a greeting by name after the device's time, in the
// member's language and varying by day, and the day; invitations waiting for an answer; then the member's pinned
// documents, those viewed most recently and those they created, each with its collection; a member with nothing
// yet is welcomed and offered a new collection. A view.
import type { Home, HomeDocument } from '@homelab/contract/home'
import { Trans, useLingui } from '@lingui/react/macro'
import type { ReactNode } from 'react'
import { Pin } from 'lucide-react'
import { Link, ToggleButton } from 'react-aria-components'
import { iconButton } from '../ui/styles.ts'
import { EmojiText } from '../ui/emoji-text.tsx'
import { ItemIcon } from '../ui/item-icon.tsx'
import { greetingAt, longDay } from './home-data.ts'
import { documentHref } from './sharing-data.ts'

interface HomePageProps {
  readonly name: string
  // The device's time when the page was drawn.
  readonly now: Date
  // Nothing while it is read.
  readonly home?: Home | undefined
  // Invitations waiting for an answer, above the lists (FR-A-19).
  readonly invitations?: ReactNode
  // Whether the member has nothing yet: no collection, no document.
  readonly first: boolean
  // The new-collection button, offered to a member with nothing yet.
  readonly newCollection?: ReactNode
  // Pinned or not, beside each document (FR-E-12).
  readonly onPin?: (documentId: string, pinned: boolean) => void
}

const Greeting = ({ name, now }: { readonly name: string; readonly now: Date }) => {
  const { t, i18n } = useLingui()
  const greeting = greetingAt(now)
  // Every wording here, made where `useLingui()` gives `t` (L-027).
  const parts = {
    morning: [
      t`Good morning, ${name}`,
      t`Morning, ${name}. Coffee first?`,
      t`Good morning, ${name}. A fresh page.`,
    ],
    afternoon: [
      t`Good afternoon, ${name}`,
      t`Hello again, ${name}`,
      t`Good afternoon, ${name}. Halfway there.`,
    ],
    evening: [
      t`Good evening, ${name}`,
      t`Evening, ${name}. Wrapping up?`,
      t`Good evening, ${name}. Nearly done.`,
    ],
    night: [t`Working late, ${name}?`, t`Quiet hours, ${name}`, t`Still at it, ${name}?`],
  }
  const words =
    greeting.part === 'monday'
      ? t`A new week, ${name}`
      : greeting.part === 'friday'
        ? t`Almost the weekend, ${name}`
        : parts[greeting.part][greeting.variant]
  return (
    <div className="grid gap-0.5">
      <h1 className="m-0 font-display">{words}</h1>
      <p className="m-0 text-muted">{longDay(now, i18n.locale)}</p>
    </div>
  )
}

// A document pinned or not, as the prototype's pin beside it: one name, pressed while pinned.
export const PinToggle = ({
  title,
  pinned,
  onChange,
}: {
  readonly title: string
  readonly pinned: boolean
  readonly onChange: (pinned: boolean) => void
}) => {
  const { t } = useLingui()
  return (
    <ToggleButton
      isSelected={pinned}
      onChange={onChange}
      aria-label={t`Pin ${title}`}
      className={`${iconButton} aria-pressed:text-accent`}
    >
      <Pin size={16} aria-hidden className={pinned ? 'fill-current' : ''} />
    </ToggleButton>
  )
}

const Documents = ({
  documents,
  empty,
  pinned,
  onPin,
}: {
  readonly documents: readonly HomeDocument[]
  readonly empty: string
  readonly pinned: ReadonlySet<string>
  readonly onPin?: ((documentId: string, pinned: boolean) => void) | undefined
}) =>
  documents.length === 0 ? (
    <p className="m-0 text-muted">{empty}</p>
  ) : (
    <ul className="m-0 grid list-none gap-1 p-0">
      {documents.map((document) => (
        <li
          key={document.id}
          className="flex items-center gap-2 rounded-control px-1 py-1 hover:bg-sunken"
        >
          <ItemIcon icon={document.icon} folder={false} />
          <span className="grid min-w-0 flex-1">
            <Link
              href={documentHref(document.id)}
              className="truncate text-ink outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent"
            >
              <EmojiText text={document.title} />
            </Link>
            <span className="truncate text-[12px] text-muted">
              <EmojiText text={document.collection.name} />
            </span>
          </span>
          {onPin === undefined ? null : (
            <PinToggle
              title={document.title}
              pinned={pinned.has(document.id)}
              onChange={(chosen) => {
                onPin(document.id, chosen)
              }}
            />
          )}
        </li>
      ))}
    </ul>
  )

export const HomePage = ({
  name,
  now,
  home,
  invitations,
  first,
  newCollection,
  onPin,
}: HomePageProps) => {
  const { t } = useLingui()
  const pinned = new Set(home?.pinned.map((document) => document.id))
  return (
    <div className="grid max-w-3xl gap-6">
      <Greeting name={name} now={now} />
      {invitations}
      {first ? (
        <div className="grid justify-items-start gap-2 rounded-panel border border-line bg-sunken p-5">
          <h2 className="m-0 font-display text-[1.25rem]">
            <Trans>Welcome to homelab</Trans>
          </h2>
          <p className="m-0">
            <Trans>
              Start with a personal collection for your own notes, or open a shared collection from
              the sidebar.
            </Trans>
          </p>
          {newCollection}
        </div>
      ) : null}
      {home === undefined ? null : (
        <>
          <section aria-labelledby="home-pinned" className="grid gap-2">
            <h2 id="home-pinned" className="m-0">
              <Trans>Pinned</Trans>
            </h2>
            <Documents
              documents={home.pinned}
              empty={t`Pin a document to keep it here: choose Pin in its menu.`}
              pinned={pinned}
              onPin={onPin}
            />
          </section>
          <section aria-labelledby="home-recent" className="grid gap-2">
            <h2 id="home-recent" className="m-0">
              <Trans>Recently viewed</Trans>
            </h2>
            <Documents
              documents={home.recent}
              empty={t`Documents you open appear here.`}
              pinned={pinned}
              onPin={onPin}
            />
          </section>
          <section aria-labelledby="home-created" className="grid gap-2">
            <h2 id="home-created" className="m-0">
              <Trans>Created by you</Trans>
            </h2>
            <Documents
              documents={home.created}
              empty={t`Documents you create appear here.`}
              pinned={pinned}
              onPin={onPin}
            />
          </section>
        </>
      )}
    </div>
  )
}
