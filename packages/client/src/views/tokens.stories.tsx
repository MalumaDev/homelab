// The member's tokens for agents (FR-G-10, FR-G-22); each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, within } from 'storybook/test'
import type { NewToken } from '@homelab/contract/tokens'
import { Tokens } from './tokens.tsx'

const meta = {
  component: Tokens,
  args: {
    tokens: [
      {
        id: 'tk-notes',
        name: 'Notes assistant',
        access: 'write',
        mentions: false,
        createdAt: '2026-11-20T09:00:00Z',
        expiresAt: null,
        lastUsedAt: '2026-11-25T16:30:00Z',
      },
      {
        id: 'tk-search',
        name: 'Search helper',
        access: 'read',
        mentions: false,
        createdAt: '2026-11-21T09:00:00Z',
        expiresAt: '2026-12-31T22:59:59Z',
        lastUsedAt: null,
      },
    ],
    address: 'https://kb.example.test',
    onMake: fn<(token: NewToken) => void>(),
    onRevoke: fn<(id: string) => void>(),
    onDismiss: fn<() => void>(),
  },
} satisfies Meta<typeof Tokens>
export default meta
type Story = StoryObj<typeof meta>

export const Listed: Story = {
  name: 'AC-G-10-1 two named tokens listed with their access and when each was last used',
  play: async ({ canvasElement }) => {
    const rows = within(canvasElement).getAllByRole('row')
    await expect(rows).toHaveLength(3)
    await expect(within(rows[1]!).getByText('Notes assistant')).toBeVisible()
    await expect(within(rows[1]!).getByText(/Reads and writes/)).toBeVisible()
    await expect(within(rows[1]!).getByText('Nov 25, 2026')).toBeVisible()
    await expect(within(rows[2]!).getByText(/Only reads/)).toBeVisible()
    await expect(within(rows[2]!).getByText('Never')).toBeVisible()
  },
}

export const Made: Story = {
  name: 'AC-G-10-1 a third made, reading by default, its mentions off',
  play: async ({ args, canvasElement }) => {
    const page = within(canvasElement)
    await userEvent.click(page.getByRole('button', { name: 'Make a token' }))
    await userEvent.type(page.getByLabelText('Name'), 'Release notes')
    await expect(page.queryByLabelText(/May mention members/)).toBeNull()
    await userEvent.click(page.getByRole('button', { name: 'Make the token' }))
    await expect(args.onMake).toHaveBeenCalledWith({
      name: 'Release notes',
      access: 'read',
      mentions: false,
    })
  },
}

export const MadeWriting: Story = {
  name: 'a token that writes, may mention members and expires',
  play: async ({ args, canvasElement }) => {
    const page = within(canvasElement)
    await userEvent.click(page.getByRole('button', { name: 'Make a token' }))
    await userEvent.type(page.getByLabelText('Name'), 'Editor')
    await userEvent.click(page.getByRole('radio', { name: 'Reads and writes' }))
    await userEvent.click(page.getByLabelText(/May mention members/))
    await userEvent.type(page.getByLabelText(/Refused after/), '2027-01-31')
    await userEvent.click(page.getByRole('button', { name: 'Make the token' }))
    await expect(args.onMake).toHaveBeenCalledWith({
      name: 'Editor',
      access: 'write',
      mentions: true,
      expiresAt: new Date('2027-01-31T23:59:59').toISOString(),
    })
  },
}

export const ShownOnce: Story = {
  name: 'AC-G-10-1 the token made shown once, with where an agent uses it, until dismissed',
  args: {
    made: {
      id: 'tk-release',
      name: 'Release notes',
      access: 'read',
      mentions: false,
      createdAt: '2026-11-26T09:00:00Z',
      expiresAt: null,
      lastUsedAt: null,
      token: 'hl_synthetic-token-for-the-story',
    },
  },
  play: async ({ args, canvasElement }) => {
    const page = within(canvasElement)
    await expect(page.getByLabelText('The token “Release notes”')).toHaveValue(
      'hl_synthetic-token-for-the-story',
    )
    await expect(page.getByText(/not shown again/)).toBeVisible()
    await expect(page.getByText('https://kb.example.test/mcp')).toBeVisible()
    await expect(page.getByText('https://kb.example.test/agents/SKILL.md')).toBeVisible()
    await userEvent.click(page.getByRole('button', { name: 'Done' }))
    await expect(args.onDismiss).toHaveBeenCalled()
  },
}

export const Revoked: Story = {
  name: 'AC-G-10-1 one revoked, after saying it stops working',
  play: async ({ args, canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole('button', { name: 'Revoke Search helper' }),
    )
    const dialog = await screen.findByRole('dialog')
    await expect(within(dialog).getByText(/stops working at once/)).toBeVisible()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Revoke' }))
    await expect(args.onRevoke).toHaveBeenCalledWith('tk-search')
  },
}

export const None: Story = {
  name: 'no token yet',
  args: { tokens: [] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('You have no token yet.')).toBeVisible()
  },
}

export const InLocalMode: Story = {
  name: 'AC-G-24-2 in the desktop app, agents on this computer reach its address only while the app is open',
  args: { address: 'http://127.0.0.1:41780', local: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('http://127.0.0.1:41780')).toBeVisible()
    await expect(canvas.getByText(/only while the app is open/)).toBeVisible()
  },
}
