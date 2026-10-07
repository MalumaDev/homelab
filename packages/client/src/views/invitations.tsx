// Invitations waiting for the member's answer (FR-A-19): renders what it is given (frontend.md §2).
import type { PendingInvitations } from '@homelab/contract/content'
import { Trans } from '@lingui/react/macro'
import { Button } from 'react-aria-components'

type Invitation = PendingInvitations['invitations'][number]

export const Invitations = ({
  invitations,
  onAnswer,
}: {
  readonly invitations: readonly Invitation[]
  // True to accept, false to decline.
  readonly onAnswer: (id: string, accept: boolean) => void
}) =>
  invitations.length === 0 ? null : (
    <section aria-labelledby="invitations" className="grid gap-2">
      <h2 id="invitations">
        <Trans>Invitations</Trans>
      </h2>
      <ul className="grid gap-2">
        {invitations.map(({ id, collection: { name }, from, right }) => (
          <li
            key={id}
            className="flex flex-wrap items-center gap-2 rounded-panel border border-line bg-raised p-3 text-ink"
          >
            <span className="grow">
              {right === 'edit' ? (
                <Trans>
                  {from} invites you to edit {name}
                </Trans>
              ) : (
                <Trans>
                  {from} invites you to read {name}
                </Trans>
              )}
            </span>
            <Button
              className="rounded-control border border-control px-3 py-1 text-[13px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-accent bg-accent text-on-accent"
              onPress={() => {
                onAnswer(id, true)
              }}
            >
              <Trans>Accept</Trans>
            </Button>
            <Button
              className="rounded-control border border-control px-3 py-1 text-[13px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-accent text-ink"
              onPress={() => {
                onAnswer(id, false)
              }}
            >
              <Trans>Decline</Trans>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
