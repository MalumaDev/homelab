// What a member sees for a document they may not read, or one that does not exist, as in the agreed prototype
// (FR-A-14, FR-A-11): the same screen, without a title; a note of at most 200 characters, with how many are left,
// and Ask for access; once sent, that it was, whatever the server found. A view.
import { Trans, useLingui } from '@lingui/react/macro'
import { Check, Lock } from 'lucide-react'
import { useState } from 'react'
import { Button, Form, Label, Text, TextArea, TextField } from 'react-aria-components'
import { primary, textArea } from '../ui/styles.ts'

const noteLimit = 200

export const AccessScreen = ({
  asked,
  onAsk,
}: {
  // Sent: the answer is the same whether the document exists or not (FR-A-11).
  readonly asked: boolean
  readonly onAsk: (note: string) => void
}) => {
  const { t } = useLingui()
  const [note, setNote] = useState('')
  const left = noteLimit - note.length
  return (
    <div className="mx-auto mt-12 grid max-w-md justify-items-center gap-3 text-center">
      <Lock size={32} aria-hidden className="text-muted" />
      <h1 className="m-0 text-[1.4rem] font-semibold">
        <Trans>You need access to this document</Trans>
      </h1>
      <p className="m-0 text-muted">
        <Trans>
          Its title and content are hidden. Ask for access: whoever may give it is notified, and you
          are told when it is granted.
        </Trans>
      </p>
      {asked ? (
        <output className="flex items-center gap-2 rounded-panel border border-line bg-sunken p-3 text-[14px]">
          <Check size={16} aria-hidden className="text-success" />
          <Trans>Request sent. You will be notified when access is granted.</Trans>
        </output>
      ) : (
        <Form
          className="grid w-full gap-1.5 text-start"
          onSubmit={(event) => {
            event.preventDefault()
            onAsk(note.trim())
          }}
        >
          <TextField value={note} onChange={setNote} maxLength={noteLimit} className="grid gap-1">
            <Label className="text-[13px] font-semibold">
              <Trans>Note (optional)</Trans>
            </Label>
            <TextArea rows={3} className={textArea} />
            <Text
              slot="description"
              className="justify-self-end text-[12px] text-muted tabular-nums"
            >
              {t`${left} characters left`}
            </Text>
          </TextField>
          <div>
            <Button type="submit" className={primary}>
              <Trans>Ask for access</Trans>
            </Button>
          </div>
        </Form>
      )}
    </div>
  )
}
