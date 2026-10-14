// The question asked before a dragged document changes place (FR-B-23); each story is also a test, with
// axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { MoveConfirm } from './move-confirm.tsx'

const meta = {
  component: MoveConfirm,
  args: {
    title: 'Setup',
    destination: 'Runbooks',
    isOpen: true,
    onCancel: fn<() => void>(),
    onMove: fn<() => void>(),
  },
} satisfies Meta<typeof MoveConfirm>
export default meta
type Story = StoryObj<typeof meta>

export const Asked: Story = {
  name: 'AC-B-23-1 the question names the destination; cancelled, nothing moves',
  play: async ({ args }) => {
    const dialog = await screen.findByRole('alertdialog', { name: 'Move Setup into Runbooks?' })
    await expect(dialog).toHaveTextContent(/takes the permissions of where it goes/)
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await expect(args.onCancel).toHaveBeenCalled()
    await expect(args.onMove).not.toHaveBeenCalled()
  },
}

export const Confirmed: Story = {
  play: async ({ args }) => {
    await userEvent.click(await screen.findByRole('button', { name: 'Move' }))
    await expect(args.onMove).toHaveBeenCalled()
  },
}

export const InItalian: Story = {
  globals: { language: 'it' },
  play: async () => {
    await expect(await screen.findByRole('button', { name: 'Sposta' })).toBeVisible()
  },
}

export const IntoAnotherCollection: Story = {
  name: 'AC-B-23-3 into another collection, the question warns that who reads it can change',
  args: { destination: 'Operations', warns: true },
  play: async () => {
    const dialog = await screen.findByRole('alertdialog', { name: 'Move Setup into Operations?' })
    await expect(dialog).toHaveTextContent(/the people who may read it can change/)
  },
}

export const OtherStorage: Story = {
  name: 'Between a git collection and a database one, the move is refused, saying why; nothing moves',
  args: { refused: true },
  play: async ({ args }) => {
    const dialog = await screen.findByRole('alertdialog', {
      name: 'Setup cannot move into Runbooks',
    })
    await expect(dialog).toHaveTextContent(
      /between a git collection and a database collection is not possible yet/,
    )
    await expect(screen.queryByRole('button', { name: 'Move' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    await expect(args.onCancel).toHaveBeenCalled()
    await expect(args.onMove).not.toHaveBeenCalled()
  },
}
