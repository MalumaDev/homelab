// A lock on a document (FR-C-16): who locked it and until when, ended by its editor or a collection administrator;
// a lock taken or extended for a while, against everyone else, only agents, or everyone but the editor's agents.
// Each story is also a test, with axe (decision-18).
import type { DocumentLock, NewLock } from '@homelab/contract/content'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { LockDialog, LockNotice } from './lock.tsx'

const graces: DocumentLock = {
  by: { id: 'm-grace', name: 'Grace Example' },
  until: '2026-11-26T10:30:00.000Z',
  keepOut: 'everyone',
  mine: false,
  mayEnd: false,
}

const meta = {
  component: LockNotice,
  args: { lock: graces, onEnd: fn<() => void>() },
} satisfies Meta<typeof LockNotice>
export default meta
type Story = StoryObj<typeof meta>

export const Locked: Story = {
  name: 'AC-C-16-1 a document locked by another says who and until when, and that it is only read',
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/Locked by Grace Example until .*: you can only read it\./),
    ).toBeVisible()
    await expect(canvas.queryByRole('button')).toBeNull()
  },
}

export const AgainstAgents: Story = {
  name: 'AC-C-16-2 a lock against agents only leaves the document to edit',
  args: { lock: { ...graces, keepOut: 'agents' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Locked against agents by Grace Example until/)).toBeVisible()
  },
}

export const Mine: Story = {
  name: 'AC-C-16-1 its editor’s own lock, ended by them',
  args: { lock: { ...graces, mine: true, mayEnd: true, keepOut: 'others' } },
  play: async ({ args, canvas }) => {
    await expect(
      canvas.getByText(/You locked it until .*: everyone but your agents only reads it\./),
    ).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'End the lock' }))
    await expect(args.onEnd).toHaveBeenCalled()
  },
}

export const EndedByAnAdministrator: Story = {
  name: 'AC-C-16-2 a collection administrator ends another’s lock',
  args: { lock: { ...graces, mayEnd: true } },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'End the lock' }))
    await expect(args.onEnd).toHaveBeenCalled()
  },
}

const taken = fn<(lock: NewLock) => void>()

export const Taking: Story = {
  name: 'AC-C-16-1 a lock taken for 30 minutes against everyone else, by default',
  render: () => <LockDialog isOpen extending={false} onClose={fn<() => void>()} onLock={taken} />,
  play: async ({ canvasElement }) => {
    const dialog = within(canvasElement.ownerDocument.body).getByRole('dialog')
    await expect(within(dialog).getByRole('radio', { name: '30 minutes' })).toBeChecked()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Lock' }))
    await expect(taken).toHaveBeenLastCalledWith({ minutes: 30, keepOut: 'everyone' })
  },
}

export const AgainstAgentsTaken: Story = {
  name: 'AC-C-16-2 a lock extended for an hour, against agents only',
  render: () => <LockDialog isOpen extending onClose={fn<() => void>()} onLock={taken} />,
  play: async ({ canvasElement }) => {
    const dialog = within(canvasElement.ownerDocument.body).getByRole('dialog')
    await userEvent.click(within(dialog).getByRole('radio', { name: '1 hour' }))
    await userEvent.click(within(dialog).getByRole('radio', { name: 'Only agents' }))
    await userEvent.click(within(dialog).getByRole('button', { name: 'Extend' }))
    await expect(taken).toHaveBeenLastCalledWith({ minutes: 60, keepOut: 'agents' })
  },
}
