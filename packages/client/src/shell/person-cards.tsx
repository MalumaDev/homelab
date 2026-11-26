// The one person's card of a page (FR-E-15): opened beside whichever name or face asked, read for the
// collection the page is in, closed with Escape or its button, the focus back where it was. A container.
import { useQuery } from '@tanstack/react-query'
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { Dialog, Popover } from 'react-aria-components'
import { useLingui } from '@lingui/react/macro'
import { api } from '../api/client.ts'
import { PeopleProvider, PersonCardView, type ShowPerson } from '../views/person-card.tsx'

export const PersonCards = ({
  collectionId,
  children,
}: {
  readonly collectionId: string
  readonly children: ReactNode
}) => {
  const { t } = useLingui()
  const [shown, setShown] = useState<string>()
  const [agent, setAgent] = useState<string>()
  const anchor = useRef<Element | null>(null)
  const show = useMemo<ShowPerson>(
    () => (memberId, at, by) => {
      anchor.current = at
      setShown(memberId)
      setAgent(by)
    },
    [],
  )
  const card = useQuery({
    queryKey: ['person', shown, collectionId],
    queryFn: async () => api.person(shown ?? '', collectionId),
    enabled: shown !== undefined,
  })
  const close = () => {
    setShown(undefined)
  }
  return (
    <PeopleProvider value={show}>
      {children}
      <Popover
        triggerRef={anchor}
        isOpen={shown !== undefined}
        onOpenChange={(open) => {
          if (!open) close()
        }}
        placement="bottom start"
        className="w-[min(22rem,calc(100vw-32px))] rounded-panel border border-line bg-raised text-ink shadow-raise"
      >
        <Dialog
          aria-label={card.data === undefined ? t`Details` : t`Details: ${agent ?? card.data.name}`}
          className="outline-none"
        >
          <PersonCardView card={card.data} agent={agent} onClose={close} />
        </Dialog>
      </Popover>
    </PeopleProvider>
  )
}
