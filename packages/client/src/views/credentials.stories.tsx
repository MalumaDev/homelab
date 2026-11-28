// The member's git credentials (FR-G-18); each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, within } from 'storybook/test'
import type { CredentialSharing, NewCredential } from '@homelab/contract/credentials'
import { Credentials } from './credentials.tsx'

const meta = {
  component: Credentials,
  args: {
    credentials: [
      {
        id: 'k-deploy',
        name: 'Deploy key',
        kind: 'ssh',
        user: null,
        owner: { id: 'm-ada', name: 'Ada Example' },
        mine: true,
        sharing: { members: [{ id: 'm-grace', name: 'Grace Example' }], groups: ['Platform team'] },
        usedBy: [{ id: 'c-handbook', name: 'Handbook' }],
        createdAt: '2026-11-20T09:00:00Z',
      },
      {
        id: 't-ci',
        name: 'CI token',
        kind: 'token',
        user: 'robot',
        owner: { id: 'm-ada', name: 'Ada Example' },
        mine: true,
        sharing: { members: [], groups: [] },
        usedBy: [],
        createdAt: '2026-11-21T09:00:00Z',
      },
      {
        id: 't-release',
        name: 'Release automation',
        kind: 'token',
        user: null,
        owner: { id: 'm-grace', name: 'Grace Example' },
        mine: false,
        sharing: null,
        usedBy: null,
        createdAt: '2026-11-22T09:00:00Z',
      },
    ],
    search: { query: '', onQueryChange: fn<(query: string) => void>(), found: [] },
    onAdd: fn<(credential: NewCredential) => void>(),
    onRename: fn<(id: string, name: string) => void>(),
    onShare: fn<(id: string, sharing: CredentialSharing) => void>(),
    onDelete: fn<(id: string) => void>(),
  },
} satisfies Meta<typeof Credentials>
export default meta
type Story = StoryObj<typeof meta>

export const Listed: Story = {
  name: 'AC-G-18-1 their own and those shared with them, never a value; their own with whom it is shared and what uses it',
  play: async ({ canvasElement }) => {
    const page = within(canvasElement)
    const rows = page.getAllByRole('row')
    await expect(rows).toHaveLength(4)
    await expect(within(rows[1]!).getByText('Platform team, Grace Example')).toBeVisible()
    await expect(within(rows[1]!).getByText('Handbook')).toBeVisible()
    await expect(within(rows[2]!).getByText('No one')).toBeVisible()
    await expect(within(rows[2]!).getByText('Not used yet')).toBeVisible()
    await expect(within(rows[3]!).getByText(/shared by Grace Example/)).toBeVisible()
    await expect(within(rows[3]!).queryByRole('button')).toBeNull()
  },
}

export const Added: Story = {
  name: 'a token added with its name and optional user name',
  play: async ({ args, canvasElement }) => {
    const page = within(canvasElement)
    await userEvent.click(page.getByRole('button', { name: 'Add a credential' }))
    await userEvent.type(page.getByLabelText('Name'), 'Mirror token')
    await userEvent.type(page.getByLabelText('User name (optional)'), 'mirror')
    await userEvent.type(page.getByLabelText(/^Token/), 'tok-synthetic-1')
    await userEvent.click(page.getByRole('button', { name: 'Add the credential' }))
    await expect(args.onAdd).toHaveBeenCalledWith({
      name: 'Mirror token',
      kind: 'token',
      token: 'tok-synthetic-1',
      user: 'mirror',
    })
  },
}

export const Deleting: Story = {
  name: 'a deletion says first which bindings it stops',
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Delete Deploy key' }))
    const dialog = await screen.findByRole('dialog')
    await expect(
      within(dialog).getByText('These bindings stop until they are given another credential:'),
    ).toBeVisible()
    await expect(within(dialog).getByText('Handbook')).toBeVisible()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }))
    await expect(args.onDelete).toHaveBeenCalledWith('k-deploy')
  },
}

export const Unshared: Story = {
  name: 'a share taken back from a group',
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Share Deploy key' }))
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: /Remove Platform team/ }))
    await expect(args.onShare).toHaveBeenCalledWith('k-deploy', {
      members: ['m-grace'],
      groups: [],
    })
  },
}

export const None: Story = {
  name: 'no credential yet',
  args: { credentials: [] },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText('You have no credential yet, and none is shared with you.'),
    ).toBeVisible()
  },
}

export const InLocalMode: Story = {
  name: 'AC-G-23-2 alone in the desktop app, a credential is not offered to share',
  render: ({ onShare: _shared, ...args }) => <Credentials {...args} />,
  play: async ({ canvasElement }) => {
    const page = within(canvasElement)
    await expect(page.getByRole('button', { name: 'Rename Deploy key' })).toBeVisible()
    await expect(page.queryByRole('button', { name: /^Share / })).toBeNull()
  },
}
