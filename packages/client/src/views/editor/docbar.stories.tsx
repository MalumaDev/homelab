// The bar above a document: whether what was typed is saved, and who else is here (FR-C-04, FR-C-05,
// FR-C-12); each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent } from 'storybook/test'
import { DocBar } from './docbar.tsx'

const meta = {
  component: DocBar,
  args: { status: 'saved', others: [] },
} satisfies Meta<typeof DocBar>
export default meta
type Story = StoryObj<typeof meta>

export const Saved: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Saved')
  },
}

export const Saving: Story = {
  args: { status: 'saving' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Saving…')
  },
}

export const Opening: Story = {
  name: 'AC-C-09-3 while the document opens, the bar says so, not read-only',
  args: { status: 'opening' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Opening…')
  },
}

export const ReadOnly: Story = {
  args: { status: 'read-only' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Read-only')
  },
}

export const EditRightGone: Story = {
  name: 'AC-C-12-1 an editor whose right was taken away is told, and what they type is not kept',
  args: { status: 'no-longer-editable' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'You can no longer edit this document: what you typed since was not saved.',
    )
  },
}

export const Offline: Story = {
  args: { status: 'offline' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Offline: reconnecting…')
  },
}

export const Others: Story = {
  name: 'AC-C-04-1 who else is here, an agent marked as one',
  args: {
    others: [
      { id: 1, name: 'Grace Example', agent: false },
      { id: 2, name: 'Release bot', agent: true },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Also here: Grace Example, Release bot (agent)')).toBeVisible()
  },
}

export const CheckNow: Story = {
  name: 'In a git collection, the bar checks for changes made outside now, and says it is checking',
  args: { check: { onCheck: fn<() => void>(), checking: false } },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Check for updates now' }))
    await expect(args.check?.onCheck).toHaveBeenCalled()
  },
}

export const Checking: Story = {
  args: { check: { onCheck: fn<() => void>(), checking: true } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Checking…' })).toBeDisabled()
  },
}
