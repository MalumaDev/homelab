// Asked before a dragged document changes place: it goes under another document or the collection's top,
// with everything under it, and takes the permissions found there (FR-B-23, FR-A-09). A view.
import { Trans, useLingui } from '@lingui/react/macro'
import { Button, Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components'
import { primary, secondary } from '../ui/styles.ts'

interface MoveConfirmProps {
  readonly title: string
  readonly destination: string
  // Into another collection, where other people may read it (FR-B-23).
  readonly warns?: boolean
  readonly isOpen: boolean
  readonly onCancel: () => void
  readonly onMove: () => void
}

export const MoveConfirm = ({
  title,
  destination,
  warns = false,
  isOpen,
  onCancel,
  onMove,
}: MoveConfirmProps) => {
  const { t } = useLingui()
  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onCancel()
      }}
      isDismissable
      className="fixed inset-0 z-30 grid place-items-center bg-ink/30 p-4"
    >
      <Modal className="w-full max-w-md rounded-panel border border-line bg-raised p-5 text-ink shadow-dialog">
        <Dialog role="alertdialog" className="grid gap-3 outline-none">
          <Heading slot="title" className="text-lg font-semibold">
            {t`Move ${title} into ${destination}?`}
          </Heading>
          <p className="text-[14px] text-muted">
            <Trans>
              The documents under it go with it, and it takes the permissions of where it goes.
            </Trans>
          </p>
          {warns ? (
            <p className="text-[14px] font-semibold">
              <Trans>It goes into another collection: the people who may read it can change.</Trans>
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button onPress={onCancel} className={secondary}>
              <Trans>Cancel</Trans>
            </Button>
            <Button onPress={onMove} className={primary}>
              <Trans>Move</Trans>
            </Button>
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
