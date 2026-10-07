// Invitations waiting for an answer; each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent } from 'storybook/test'
import { Invitations } from './invitations.tsx'

const meta = {
  component: Invitations,
  args: {
    invitations: [
      { id: 'i1', collection: { id: 'c1', name: 'Recipes' }, from: 'Ada Example', right: 'read' },
      { id: 'i2', collection: { id: 'c2', name: 'Trips' }, from: 'Grace Example', right: 'edit' },
    ],
    onAnswer: fn<(id: string, accept: boolean) => void>(),
  },
} satisfies Meta<typeof Invitations>
export default meta
type Story = StoryObj<typeof meta>

export const Waiting: Story = {
  name: 'AC-A-19-1 the invited member is told, and accepts or declines',
  play: async ({ args, canvas }) => {
    await expect(canvas.getByText('Ada Example invites you to read Recipes')).toBeVisible()
    await expect(canvas.getByText('Grace Example invites you to edit Trips')).toBeVisible()
    const [accept] = canvas.getAllByRole('button', { name: 'Accept' })
    if (accept !== undefined) await userEvent.click(accept)
    await expect(args.onAnswer).toHaveBeenCalledWith('i1', true)
    const [, decline] = canvas.getAllByRole('button', { name: 'Decline' })
    if (decline !== undefined) await userEvent.click(decline)
    await expect(args.onAnswer).toHaveBeenCalledWith('i2', false)
  },
}

export const None: Story = {
  args: { invitations: [] },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('heading', { name: 'Invitations' })).toBeNull()
  },
}
