// A collection's page: its name, its documents, and the name changed by its administrators (FR-A-07, FR-G-12); each
// story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent } from 'storybook/test'
import { Documents } from './documents.tsx'

const meta = {
  component: Documents,
  args: {
    name: 'Team handbook',
    yourRole: 'admin',
    documents: [
      { id: 'd1', title: 'Onboarding', hasChildren: true, editable: true, icon: null },
      { id: 'd2', title: 'Holidays', hasChildren: false, editable: true, icon: null },
    ],
  },
} satisfies Meta<typeof Documents>
export default meta
type Story = StoryObj<typeof meta>

export const Renamed: Story = {
  name: 'AC-G-12-1 its administrators rename it from its page',
  args: { onRename: fn<() => void>() },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Rename' }))
    await expect(args.onRename).toHaveBeenCalled()
  },
}

export const ForAReader: Story = {
  name: 'a reader is not offered to rename it',
  args: { yourRole: 'reader' },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: 'Rename' })).toBeNull()
  },
}
