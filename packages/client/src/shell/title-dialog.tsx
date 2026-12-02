// Asks for a document's title, to create a document or to rename one (FR-B-04, FR-B-05, FR-B-18).
import { Trans } from '@lingui/react/macro'
import { Button, Dialog, Form, Heading, Modal, ModalOverlay } from 'react-aria-components'
import { ErrorNotice } from '../ui/feedback.tsx'
import { TitleField } from '../ui/title-field.tsx'

interface TitleDialogProps {
  readonly heading: string
  readonly action: string
  readonly defaultTitle?: string
  readonly isOpen: boolean
  readonly onClose: () => void
  readonly onSubmit: (title: string) => void
  readonly error?: unknown
}

export const TitleDialog = ({
  heading,
  action,
  defaultTitle = '',
  isOpen,
  onClose,
  onSubmit,
  error,
}: TitleDialogProps) => (
  <ModalOverlay
    isOpen={isOpen}
    onOpenChange={(open) => {
      if (!open) onClose()
    }}
    isDismissable
    className="fixed inset-0 z-30 grid place-items-center bg-ink/30 p-4"
  >
    <Modal className="w-full max-w-md rounded-panel border border-line bg-raised p-5 text-ink shadow-dialog">
      <Dialog className="outline-none">
        <Heading slot="title" className="mb-3 text-lg font-semibold">
          {heading}
        </Heading>
        <Form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            const form = new FormData(event.currentTarget)
            const title = form.get('title')
            onSubmit(typeof title === 'string' ? title : '')
          }}
        >
          <TitleField defaultValue={defaultTitle} />
          {error === undefined ? null : <ErrorNotice error={error} />}
          <div className="flex justify-end gap-2">
            <Button
              onPress={onClose}
              className="rounded-control border border-control px-3 py-1.5 text-[14px] font-semibold text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Trans>Cancel</Trans>
            </Button>
            <Button
              type="submit"
              className="rounded-control bg-accent px-3 py-1.5 text-[14px] font-semibold text-on-accent outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {action}
            </Button>
          </div>
        </Form>
      </Dialog>
    </Modal>
  </ModalOverlay>
)
