// Creating a collection alone in the desktop app (FR-G-23, FR-G-25); each story is also a test, with axe
// (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent } from 'storybook/test'
import type { NewCollection as Created } from '@homelab/contract/content'
import { NewCollection } from './new-collection.tsx'

const meta = {
  component: NewCollection,
  args: { isAdmin: true, local: true, onCreate: fn<(collection: Created) => void>() },
} satisfies Meta<typeof NewCollection>
export default meta
type Story = StoryObj<typeof meta>

export const Local: Story = {}

export const LocalWithoutGit: Story = {
  name: 'AC-G-25-1 a git collection asked for with no git on the computer',
  args: { git: 'missing' },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText('Git repository'))
    await expect(canvas.getByRole('alert')).toHaveTextContent(/this computer has none/)
  },
}

export const LocalWithOldGit: Story = {
  name: 'AC-G-25-1 a git collection asked for with a git not fixed',
  args: { git: 'outdated' },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText('Git repository'))
    await expect(canvas.getByRole('alert')).toHaveTextContent(/too old/)
  },
}
