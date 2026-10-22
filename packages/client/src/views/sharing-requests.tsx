// Making a personal collection shared (FR-B-21): its owner asks, from the collection's page, after a question,
// and sees the request waiting, or its answer with the reason given; an administrator answers from the
// administration's requests, seeing what each invitation would become, and approves it, or declines it with a
// reason if they wish; with the approval off in the settings, the owner makes it shared at once. Designed in
// S5b step 2, built in step 9. Views.
import { Trans, useLingui } from '@lingui/react/macro'
import { Clock, Share2, Users, X } from 'lucide-react'
import { useState } from 'react'
import { Button, Form, Label, TextArea, TextField } from 'react-aria-components'
import { danger, primary, secondary, textArea } from '../ui/styles.ts'
import { shortDate } from './sharing-data.ts'

export type OwnerRequest =
  | { readonly state: 'none' }
  | { readonly state: 'waiting'; readonly askedAt: string }
  | {
      readonly state: 'declined'
      readonly by: string
      readonly reason: string | null
      readonly answeredAt: string
    }

// On a personal collection's page, for its owner only.
export const ShareRequestPanel = ({
  request,
  onAsk,
  approval = true,
}: {
  readonly request: OwnerRequest
  readonly onAsk: () => void
  // Whether an administrator approves it; with the approval off, the owner makes it shared at once (FR-B-21).
  readonly approval?: boolean
}) => {
  const { i18n } = useLingui()
  const [asking, setAsking] = useState(false)
  if (request.state === 'waiting') {
    const day = shortDate(request.askedAt, i18n.locale)
    return (
      <output className="my-3 flex gap-3 rounded-panel border border-line bg-sunken p-3 text-[14px]">
        <Clock size={18} aria-hidden className="mt-0.5 shrink-0 text-muted" />
        <p className="m-0">
          <Trans>
            Asked on {day} to make this collection shared. An administrator answers it; you will be
            told.
          </Trans>
        </p>
      </output>
    )
  }
  const by = request.state === 'declined' ? request.by : ''
  const reason = request.state === 'declined' ? request.reason : null
  return (
    <div className="my-3 grid gap-2 rounded-panel border border-line p-3 text-[14px]">
      {request.state === 'declined' ? (
        <output className="flex gap-2">
          <X size={18} aria-hidden className="mt-0.5 shrink-0 text-danger" />
          <p className="m-0">
            {reason === null ? (
              <Trans>{by} declined making this collection shared.</Trans>
            ) : (
              <Trans>
                {by} declined making this collection shared: “{reason}”
              </Trans>
            )}
          </p>
        </output>
      ) : null}
      <p className="m-0 text-muted">
        <Trans>
          Shared, it becomes a team's collection: groups and members keep the access you gave them,
          you become its collection administrator, and administrators see it as any shared
          collection. It cannot be made personal again.
        </Trans>
      </p>
      {asking ? (
        <div role="alert" className="grid gap-2">
          <p className="m-0 font-semibold">
            {approval ? (
              <Trans>
                Ask the administrators to make this collection shared? Once they approve, it cannot
                be undone.
              </Trans>
            ) : (
              <Trans>Make this collection shared now? It cannot be undone.</Trans>
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              onPress={() => {
                setAsking(false)
              }}
              className={secondary}
            >
              <Trans>Cancel</Trans>
            </Button>
            <Button
              onPress={() => {
                setAsking(false)
                onAsk()
              }}
              className={primary}
            >
              {approval ? <Trans>Ask</Trans> : <Trans>Make it shared</Trans>}
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <Button
            onPress={() => {
              setAsking(true)
            }}
            className={`inline-flex items-center gap-1.5 ${secondary}`}
          >
            <Share2 size={16} aria-hidden />
            {!approval ? (
              <Trans>Make it shared</Trans>
            ) : request.state === 'declined' ? (
              <Trans>Ask again</Trans>
            ) : (
              <Trans>Ask to make it shared</Trans>
            )}
          </Button>
        </div>
      )}
    </div>
  )
}

export interface SharingRequest {
  readonly id: string
  readonly collection: string
  readonly owner: string
  readonly askedAt: string
  // What each of the collection's invitations becomes once shared; a member's unanswered one is dropped.
  readonly becomes: readonly {
    readonly name: string
    readonly group: boolean
    readonly role: 'reader' | 'writer' | 'dropped'
  }[]
}

const RequestCard = ({
  request,
  onApprove,
  onDecline,
}: {
  readonly request: SharingRequest
  readonly onApprove: () => void
  readonly onDecline: (reason: string | null) => void
}) => {
  const { t, i18n } = useLingui()
  const [declining, setDeclining] = useState(false)
  const [reason, setReason] = useState('')
  const owner = request.owner
  const day = shortDate(request.askedAt, i18n.locale)
  const roles: Readonly<Record<SharingRequest['becomes'][number]['role'], string>> = {
    reader: t`Reader`,
    writer: t`Writer`,
    dropped: t`Invitation not accepted: dropped`,
  }
  return (
    <article
      aria-label={request.collection}
      className="grid gap-3 rounded-panel border border-line bg-raised p-4"
    >
      <header>
        <h3 className="m-0 text-[16px] font-semibold">{request.collection}</h3>
        <p className="m-0 text-[13px] text-muted">
          <Trans>
            Asked by {owner} on {day}
          </Trans>
        </p>
      </header>
      <div>
        <h4 className="m-0 mb-1 text-[13px] font-semibold">
          <Trans>Once shared</Trans>
        </h4>
        <dl className="m-0 grid gap-1 text-[14px]">
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2.5">
            <dt>{owner}</dt>
            <dd className="m-0 text-muted">
              <Trans>Collection administrator</Trans>
            </dd>
          </div>
          {request.becomes.map((each) => (
            <div key={each.name} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2.5">
              <dt className="inline-flex items-center gap-1.5">
                {each.group ? <Users size={14} aria-hidden className="text-muted" /> : null}
                {each.name}
                {each.group ? <span className="sr-only">{t`group`}</span> : null}
              </dt>
              <dd className="m-0 text-muted">{roles[each.role]}</dd>
            </div>
          ))}
        </dl>
      </div>
      {declining ? (
        <Form
          className="grid gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            onDecline(reason.trim() === '' ? null : reason.trim())
          }}
        >
          <TextField value={reason} onChange={setReason} maxLength={500} className="grid gap-1">
            <Label className="text-[13px] font-semibold">
              <Trans>Reason, told to {owner} (optional)</Trans>
            </Label>
            <TextArea rows={2} className={textArea} />
          </TextField>
          <div className="flex flex-wrap gap-2">
            <Button
              onPress={() => {
                setDeclining(false)
              }}
              className={secondary}
            >
              <Trans>Cancel</Trans>
            </Button>
            <Button type="submit" className={danger}>
              <Trans>Decline</Trans>
            </Button>
          </div>
        </Form>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button onPress={onApprove} className={primary}>
            <Trans>Approve</Trans>
          </Button>
          <Button
            onPress={() => {
              setDeclining(true)
            }}
            className={secondary}
          >
            <Trans>Decline…</Trans>
          </Button>
        </div>
      )}
    </article>
  )
}

// The administration's requests: those waiting for an answer, oldest first.
export const SharingRequestsPanel = ({
  requests,
  onApprove,
  onDecline,
}: {
  readonly requests: readonly SharingRequest[]
  readonly onApprove: (requestId: string) => void
  readonly onDecline: (requestId: string, reason: string | null) => void
}) => (
  <section aria-labelledby="requests-title" className="grid max-w-3xl gap-3.5">
    <header>
      <h2 id="requests-title" className="m-0">
        <Trans>Requests</Trans>
      </h2>
      <p className="m-0 text-muted">
        <Trans>
          Personal collections their owners ask to make shared. You see who would have which role,
          not their documents.
        </Trans>
      </p>
    </header>
    {requests.length === 0 ? (
      <p className="m-0 text-muted">
        <Trans>No requests waiting.</Trans>
      </p>
    ) : (
      requests.map((request) => (
        <RequestCard
          key={request.id}
          request={request}
          onApprove={() => {
            onApprove(request.id)
          }}
          onDecline={(reason) => {
            onDecline(request.id, reason)
          }}
        />
      ))
    )}
  </section>
)
