// A person's card, as in the agreed prototype (FR-E-15): their name, e-mail, groups and role in this collection,
// opened from wherever a member is shown. One card per page: a name asks the page's opener, given by
// `PeopleProvider`, to show it beside itself; with no opener, the name is plain text. Views.
import type { PersonCard } from '@homelab/contract/people'
import { Trans, useLingui } from '@lingui/react/macro'
import { X } from 'lucide-react'
import { createContext, useContext, type ReactNode } from 'react'
import { Button } from 'react-aria-components'
import { iconButton } from '../ui/styles.ts'
import { initials } from './comments-data.ts'

// Shows a member's card beside the element that asked for it.
export type ShowPerson = (memberId: string, at: Element) => void

const People = createContext<ShowPerson | undefined>(undefined)
export const PeopleProvider = People.Provider
export const usePeople = (): ShowPerson | undefined => useContext(People)

// A member's name, or anything that stands for them (their face), that opens their card.
export const PersonName = ({
  memberId,
  name,
  children,
  className = '',
}: {
  readonly memberId: string
  readonly name: string
  readonly children?: ReactNode
  readonly className?: string
}) => {
  const { t } = useLingui()
  const show = usePeople()
  if (show === undefined || memberId === '')
    return <span className={className}>{children ?? name}</span>
  return (
    <Button
      {...(children === undefined ? {} : { 'aria-label': t`Details: ${name}` })}
      onPress={(event) => {
        show(memberId, event.target)
      }}
      className={`cursor-pointer rounded-control outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent ${className}`}
    >
      {children ?? name}
    </Button>
  )
}

export const PersonCardView = ({
  card,
  onClose,
}: {
  readonly card: PersonCard | undefined
  readonly onClose: () => void
}) => {
  const { t } = useLingui()
  const role = card?.role ?? null
  const roleNames: Readonly<Record<NonNullable<PersonCard['role']>, string>> = {
    owner: t`Owner`,
    admin: t`Collection administrator`,
    writer: t`Writer`,
    reader: t`Reader`,
  }
  return (
    <div className="grid">
      <div className="flex items-center justify-between gap-3 border-b border-line px-3 py-2.5">
        <h2 className="m-0 flex items-center gap-2 text-[15px] font-semibold">
          <span
            aria-hidden
            className="grid size-[22px] shrink-0 place-items-center rounded-full border border-control bg-sunken text-[10px] font-semibold"
          >
            {initials(card?.name ?? '')}
          </span>
          {card?.name ?? t`Loading…`}
        </h2>
        <Button aria-label={t`Close`} onPress={onClose} className={iconButton}>
          <X size={16} aria-hidden />
        </Button>
      </div>
      {card === undefined ? null : (
        <dl className="m-0 grid gap-2 px-3 py-2.5 text-[13px]">
          <div className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] gap-2.5">
            <dt className="text-muted">
              <Trans>E-mail</Trans>
            </dt>
            <dd className="m-0 [overflow-wrap:anywhere]">{card.email ?? '—'}</dd>
          </div>
          <div className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] gap-2.5">
            <dt className="text-muted">
              <Trans>Groups</Trans>
            </dt>
            <dd className="m-0 [overflow-wrap:anywhere]">
              {card.groups.length === 0 ? '—' : card.groups.join(', ')}
            </dd>
          </div>
          {role === null ? null : (
            <div className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] gap-2.5">
              <dt className="text-muted">
                <Trans>Role in this collection</Trans>
              </dt>
              <dd className="m-0">{roleNames[role]}</dd>
            </div>
          )}
        </dl>
      )}
    </div>
  )
}
