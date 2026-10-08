// Creating a collection: personal for anyone, shared for administrators (FR-B-01, FR-B-16).
import type { NewCollection as Created } from '@homelab/contract/content'
import { Trans } from '@lingui/react/macro'
import { useState } from 'react'
import {
  Button,
  Form,
  Input,
  Label,
  RadioButton,
  RadioField,
  RadioGroup,
  TextField,
} from 'react-aria-components'
import { ErrorNotice } from '../ui/feedback.tsx'
import { defaultKind, kindOf, type Kind } from './kinds.ts'

interface NewCollectionProps {
  readonly isAdmin: boolean
  readonly onCreate: (collection: Created) => void
  readonly error?: unknown
}

export const NewCollection = ({ isAdmin, onCreate, error }: NewCollectionProps) => {
  const [kind, setKind] = useState<Kind>(defaultKind)
  return (
    <Form
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        const name = form.get('name')
        onCreate({ name: typeof name === 'string' ? name : '', kind })
      }}
    >
      <TextField name="name" isRequired>
        <Label>
          <Trans>Name</Trans>
        </Label>
        <Input />
      </TextField>
      {isAdmin ? (
        <RadioGroup
          value={kind}
          onChange={(value) => {
            setKind(kindOf(value))
          }}
        >
          <Label>
            <Trans>Kind</Trans>
          </Label>
          <RadioField value="personal" className="flex">
            <RadioButton className="group inline-flex cursor-pointer items-center gap-2 py-1">
              <span
                aria-hidden
                className="grid size-4 place-items-center rounded-full border border-control group-focus-visible:ring-2 group-focus-visible:ring-accent"
              >
                <span className="size-2 rounded-full group-selected:bg-accent" />
              </span>
              <Trans>Personal</Trans>
            </RadioButton>
          </RadioField>
          <RadioField value="shared" className="flex">
            <RadioButton className="group inline-flex cursor-pointer items-center gap-2 py-1">
              <span
                aria-hidden
                className="grid size-4 place-items-center rounded-full border border-control group-focus-visible:ring-2 group-focus-visible:ring-accent"
              >
                <span className="size-2 rounded-full group-selected:bg-accent" />
              </span>
              <Trans>Shared</Trans>
            </RadioButton>
          </RadioField>
        </RadioGroup>
      ) : null}
      {kind === defaultKind ? (
        <p>
          <Trans>
            Only you can see a personal collection, and those you invite. It is private within the
            system, not from whoever runs the server.
          </Trans>
        </p>
      ) : null}
      {error === undefined ? null : <ErrorNotice error={error} />}
      <Button type="submit">
        <Trans>Create collection</Trans>
      </Button>
    </Form>
  )
}
