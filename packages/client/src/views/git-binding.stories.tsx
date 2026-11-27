// A bound collection's git mark and its details (FR-G-17); each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, within } from 'storybook/test'
import { GitBinding } from './git-binding.tsx'

const now = new Date('2026-11-24T10:00:00Z')
const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString()

const details = {
  id: 'b-handbook',
  folder: 'docs',
  perMember: false,
  agentFiles: false,
  credential: { kind: 'token' as const, name: 'Release automation' },
  pushedAt: minutesAgo(12),
  calledAt: minutesAgo(2),
  error: null,
}

const meta = {
  component: GitBinding,
  args: {
    name: 'Handbook',
    binding: {
      address: 'https://git.example.test/team/handbook.git',
      branch: 'main',
      fetchedAt: minutesAgo(5),
      details: null,
    },
    now,
    checking: false,
    onCheck: fn<() => void>(),
  },
} satisfies Meta<typeof GitBinding>
export default meta
type Story = StoryObj<typeof meta>

const opened = async (canvasElement: HTMLElement) => {
  await userEvent.click(within(canvasElement).getByRole('button', { name: /^Git: details/ }))
  return screen.findByRole('dialog')
}

export const Member: Story = {
  name: 'AC-G-17-1 a writer sees the repository, the branch and the last sync, no credential detail, and checks now',
  play: async ({ args, canvasElement }) => {
    const dialog = await opened(canvasElement)
    await expect(
      within(dialog).getByText('https://git.example.test/team/handbook.git'),
    ).toBeVisible()
    await expect(within(dialog).getByText('main')).toBeVisible()
    await expect(within(dialog).getByText('5 minutes ago')).toBeVisible()
    await expect(within(dialog).queryByText('Credential')).toBeNull()
    await expect(
      within(dialog).getByText(
        'An administrator also sees the folder, the credential and the last error.',
      ),
    ).toBeVisible()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Check for updates now' }))
    await expect(args.onCheck).toHaveBeenCalled()
  },
}

export const Administrator: Story = {
  name: 'AC-G-17-1 an administrator also sees the folder, the credential’s kind, the last push, call and error',
  args: { binding: { ...meta.args.binding, details } },
  play: async ({ canvasElement }) => {
    const dialog = await opened(canvasElement)
    await expect(within(dialog).getByText('docs')).toBeVisible()
    await expect(within(dialog).getByText('HTTPS token “Release automation”')).toBeVisible()
    await expect(within(dialog).getByText('12 minutes ago')).toBeVisible()
    await expect(within(dialog).getByText('2 minutes ago')).toBeVisible()
    await expect(within(dialog).getByText('None')).toBeVisible()
  },
}

export const NeedsAttention: Story = {
  name: 'a push refused: the mark says it needs attention, the error shown to an administrator',
  args: {
    binding: {
      ...meta.args.binding,
      details: {
        ...details,
        error: 'git failed: The requested URL returned error: 403',
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await opened(canvasElement)
    await expect(
      within(dialog).getByText('git failed: The requested URL returned error: 403'),
    ).toBeVisible()
  },
}

export const Checking: Story = {
  name: 'a check running',
  args: { checking: true },
  play: async ({ canvasElement }) => {
    const dialog = await opened(canvasElement)
    await expect(within(dialog).getByRole('button', { name: 'Checking…' })).toBeDisabled()
  },
}

export const TooSoon: Story = {
  name: 'AC-G-03-3 asked within a minute of the last check: the wait told, the button off until then',
  args: { wait: 40 },
  play: async ({ canvasElement }) => {
    const dialog = await opened(canvasElement)
    await expect(
      within(dialog).getByRole('button', { name: 'Check for updates now' }),
    ).toBeDisabled()
    await expect(
      within(dialog).getByText('Checked less than a minute ago; you can check again in 40 s.'),
    ).toBeVisible()
  },
}

export const Checked: Story = {
  name: 'a check done',
  args: { outcome: 'checked' },
  play: async ({ canvasElement }) => {
    const dialog = await opened(canvasElement)
    await expect(within(dialog).getByRole('status')).toHaveTextContent('Checked just now')
  },
}
