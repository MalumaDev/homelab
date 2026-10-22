// Making a personal collection shared (FR-B-21), designed in S5b step 2: the owner's request on the collection's
// page (nothing asked, the question, waiting, declined with a reason) and the administration's requests (none,
// one with what each invitation becomes, approved, declined with a reason); each story is also a test, with axe
// (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { ShareRequestPanel, SharingRequestsPanel } from './sharing-requests.tsx'

const meta = {
  component: ShareRequestPanel,
  args: { request: { state: 'none' }, onAsk: fn<() => void>() },
} satisfies Meta<typeof ShareRequestPanel>
export default meta
type Story = StoryObj<typeof meta>

export const OwnerAsks: Story = {
  name: 'AC-B-21-1 the owner asks, after a question that says it cannot be undone',
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Ask to make it shared' }))
    const question = within(canvas.getByRole('alert'))
    await expect(question.getByText(/cannot be undone/)).toBeVisible()
    await userEvent.click(question.getByRole('button', { name: 'Ask' }))
    await expect(args.onAsk).toHaveBeenCalled()
  },
}

export const Waiting: Story = {
  name: 'AC-B-21-1 the request waiting, the collection still personal',
  args: { request: { state: 'waiting', askedAt: '2026-10-20T09:00:00.000Z' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('An administrator answers it')
    await expect(canvas.queryByRole('button')).toBeNull()
  },
}

export const Declined: Story = {
  name: 'AC-B-21-3 declined with a reason, told to the owner, who may ask again',
  args: {
    request: {
      state: 'declined',
      by: 'Grace Example',
      reason: 'Move the shared pages to Team instead.',
      answeredAt: '2026-10-20T10:00:00.000Z',
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Grace Example declined making this collection shared: “Move the shared pages to Team instead.”',
    )
    await expect(canvas.getByRole('button', { name: 'Ask again' })).toBeVisible()
  },
}

export const ApprovalOff: Story = {
  name: 'AC-B-21-4 with the approval off, the owner makes it shared at once, after the question',
  args: { approval: false },
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Make it shared' }))
    const question = within(canvas.getByRole('alert'))
    await expect(
      question.getByText('Make this collection shared now? It cannot be undone.'),
    ).toBeVisible()
    await userEvent.click(question.getByRole('button', { name: 'Make it shared' }))
    await expect(args.onAsk).toHaveBeenCalled()
  },
}

const request = {
  id: 'r1',
  collection: 'Ada’s notes',
  owner: 'Ada Example',
  askedAt: '2026-10-20T09:00:00.000Z',
  becomes: [
    { name: 'staff', group: true, role: 'reader' },
    { name: 'Dora Example', group: false, role: 'writer' },
    { name: 'Bruno Example', group: false, role: 'dropped' },
  ],
} as const

const approve = fn<(requestId: string) => void>()
const decline = fn<(requestId: string, reason: string | null) => void>()

export const NoRequests: StoryObj<typeof SharingRequestsPanel> = {
  render: () => <SharingRequestsPanel requests={[]} onApprove={approve} onDecline={decline} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByText('No requests waiting.')).toBeVisible()
  },
}

export const AdministratorApproves: StoryObj<typeof SharingRequestsPanel> = {
  name: 'AC-B-21-2 an administrator sees what each invitation becomes, and approves',
  render: () => (
    <SharingRequestsPanel requests={[request]} onApprove={approve} onDecline={decline} />
  ),
  play: async ({ canvas }) => {
    const card = within(canvas.getByRole('article', { name: 'Ada’s notes' }))
    await expect(card.getByText('Asked by Ada Example on Oct 20, 2026')).toBeVisible()
    await expect(card.getByText('Collection administrator')).toBeVisible()
    await expect(card.getByText('Reader')).toBeVisible()
    await expect(card.getByText('Writer')).toBeVisible()
    await expect(card.getByText('Invitation not accepted: dropped')).toBeVisible()
    await userEvent.click(card.getByRole('button', { name: 'Approve' }))
    await expect(approve).toHaveBeenCalledWith('r1')
  },
}

export const AdministratorDeclines: StoryObj<typeof SharingRequestsPanel> = {
  name: 'AC-B-21-3 an administrator declines with a reason',
  render: () => (
    <SharingRequestsPanel requests={[request]} onApprove={approve} onDecline={decline} />
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Decline…' }))
    await userEvent.type(
      canvas.getByRole('textbox', { name: 'Reason, told to Ada Example (optional)' }),
      'Move the shared pages to Team instead.',
    )
    await userEvent.click(canvas.getByRole('button', { name: 'Decline' }))
    await expect(decline).toHaveBeenCalledWith('r1', 'Move the shared pages to Team instead.')
  },
}
