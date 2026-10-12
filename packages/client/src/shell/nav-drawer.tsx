// The sidebar beside the page from 900 px; below that, a drawer opened from the top bar's menu button, as
// in the agreed prototype (task-65, decision-17). React Aria's modal keeps focus inside while it is open,
// Escape and the scrim close it, and focus returns to the menu button.
import { useLingui } from '@lingui/react/macro'
import { Menu, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button, Dialog, Modal, ModalOverlay } from 'react-aria-components'
import { iconButton } from '../ui/styles.ts'

export const MenuButton = ({
  open,
  onOpen,
}: {
  readonly open: boolean
  readonly onOpen: () => void
}) => {
  const { t } = useLingui()
  return (
    <Button
      aria-label={t`Open navigation`}
      aria-expanded={open}
      onPress={onOpen}
      className={iconButton}
    >
      <Menu size={18} aria-hidden />
    </Button>
  )
}

interface NavDrawerProps {
  readonly narrow: boolean
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly label: string
  readonly children: ReactNode
}

export const NavDrawer = ({ narrow, open, onOpenChange, label, children }: NavDrawerProps) => {
  const { t } = useLingui()
  if (!narrow)
    return (
      <nav
        aria-label={label}
        className="min-h-[calc(100vh-52px)] w-64 shrink-0 border-r border-line bg-bg px-2 pb-3 print:hidden"
      >
        {children}
      </nav>
    )
  return (
    <ModalOverlay
      isOpen={open}
      onOpenChange={onOpenChange}
      isDismissable
      className="fixed inset-0 z-20 bg-ink/35"
    >
      <Modal className="drawer fixed inset-y-0 left-0 w-[min(19rem,85vw)] overflow-y-auto bg-bg shadow-dialog">
        <Dialog aria-label={label} className="outline-none">
          <div className="flex min-h-[52px] items-center justify-end border-b border-line px-2">
            <Button slot="close" aria-label={t`Close navigation`} className={iconButton}>
              <X size={18} aria-hidden />
            </Button>
          </div>
          <nav aria-label={label} className="px-2 pb-3">
            {children}
          </nav>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
