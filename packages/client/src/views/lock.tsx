// A lock on a document (FR-C-16): the notice of who locked it, against whom and until when, with its end for its
// editor and a collection administrator; and the dialog that takes it, for 15 minutes to 2 hours, against everyone
// else, only agents, or everyone but the editor's agents, or extends it. Views: the container reads and saves.
import type { DocumentLock, NewLock } from '@homelab/contract/content'
import { Trans, useLingui } from '@lingui/react/macro'
import { Lock } from 'lucide-react'
import { useState } from 'react'
import { Button, Form, Label, RadioGroup } from 'react-aria-components'
import { AccessDialog } from './access/access-dialogs.tsx'
import { Choice } from './credentials.tsx'
import {
  durations,
  keepOutOf,
  keepOuts,
  lockTime,
  minutesOf,
  type KeepOut,
  type Minutes,
} from './lock-data.ts'
import { primary, secondary } from '../ui/styles.ts'

export const LockNotice = ({
  lock,
  onEnd,
}: {
  readonly lock: DocumentLock
  readonly onEnd: () => void
}) => {
  const { t, i18n } = useLingui()
  const time = lockTime(lock.until, i18n.locale)
  const { name } = lock.by
  const mine: Readonly<Record<KeepOut, string>> = {
    everyone: t`You locked it until ${time}: everyone else only reads it.`,
    agents: t`You locked it until ${time}: agents only read it.`,
    others: t`You locked it until ${time}: everyone but your agents only reads it.`,
  }
  return (
    <output className="mb-3 flex flex-wrap items-center gap-3 rounded-panel border border-line bg-sunken px-3 py-2 text-[14px]">
      <Lock size={16} aria-hidden />
      <span>
        {lock.mine ? (
          mine[lock.keepOut]
        ) : lock.keepOut === keepOuts.agents ? (
          <Trans>
            Locked against agents by {name} until {time}.
          </Trans>
        ) : (
          <Trans>
            Locked by {name} until {time}: you can only read it.
          </Trans>
        )}
      </span>
      {lock.mayEnd ? (
        <Button className={`${secondary} ms-auto`} onPress={onEnd}>
          <Trans>End the lock</Trans>
        </Button>
      ) : null}
    </output>
  )
}

export const LockDialog = ({
  isOpen,
  extending,
  onClose,
  onLock,
}: {
  readonly isOpen: boolean
  // Taken again by its editor: for a new while from now, maybe against others.
  readonly extending: boolean
  readonly onClose: () => void
  readonly onLock: (lock: NewLock) => void
}) => {
  const { t } = useLingui()
  const [minutes, setMinutes] = useState<Minutes>(30)
  const [keepOut, setKeepOut] = useState<KeepOut>(keepOuts.everyone)
  const names: Readonly<Record<Minutes, string>> = {
    15: t`15 minutes`,
    30: t`30 minutes`,
    60: t`1 hour`,
    120: t`2 hours`,
  }
  return (
    <AccessDialog
      heading={extending ? t`Extend your lock` : t`Lock this document`}
      isOpen={isOpen}
      onClose={onClose}
    >
      <Form
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          onLock({ minutes, keepOut })
          onClose()
        }}
      >
        <RadioGroup
          value={String(minutes)}
          onChange={(value) => {
            setMinutes(minutesOf(value))
          }}
          className="grid gap-1"
        >
          <Label className="font-semibold">
            <Trans>For</Trans>
          </Label>
          <div className="flex flex-wrap gap-4">
            {durations.map((each) => (
              <Choice key={each} value={String(each)}>
                {names[each]}
              </Choice>
            ))}
          </div>
        </RadioGroup>
        <RadioGroup
          value={keepOut}
          onChange={(value) => {
            setKeepOut(keepOutOf(value))
          }}
          className="grid gap-1"
        >
          <Label className="font-semibold">
            <Trans>Who only reads it meanwhile</Trans>
          </Label>
          <Choice value={keepOuts.everyone}>
            <Trans>Everyone else, members and agents</Trans>
          </Choice>
          <Choice value={keepOuts.agents}>
            <Trans>Only agents</Trans>
          </Choice>
          <Choice value={keepOuts.others}>
            <Trans>Everyone but my agents</Trans>
          </Choice>
        </RadioGroup>
        <div className="flex gap-2">
          <Button className={secondary} onPress={onClose}>
            <Trans>Cancel</Trans>
          </Button>
          <Button type="submit" className={primary}>
            {extending ? <Trans>Extend</Trans> : <Trans>Lock</Trans>}
          </Button>
        </div>
      </Form>
    </AccessDialog>
  )
}
