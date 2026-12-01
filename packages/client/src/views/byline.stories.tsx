// Who changed a document last, under its title; each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, within } from 'storybook/test'
import { Byline } from './byline.tsx'

const now = new Date('2026-12-01T10:05:00.000Z')

const meta = {
  component: Byline,
  args: {
    last: {
      id: 'v2',
      number: 2,
      createdAt: '2026-12-01T10:00:00.000Z',
      authors: [
        { name: 'Ada Example', agent: null },
        { name: 'Release helper', agent: 'token-1' },
      ],
      outside: null,
      restoredFrom: null,
    },
    git: false,
    now,
  },
} satisfies Meta<typeof Byline>
export default meta
type Story = StoryObj<typeof meta>

export const PersonAndAgent: Story = {
  name: 'the last change with its person and its agent, told apart',
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText(
        'Edited 5 minutes ago by Ada Example, Release helper (agent)',
      ),
    ).toBeVisible()
  },
}

export const InGit: Story = {
  name: 'a git collection’s document says its text is markdown in git',
  args: { git: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Markdown in git')).toBeVisible()
  },
}
