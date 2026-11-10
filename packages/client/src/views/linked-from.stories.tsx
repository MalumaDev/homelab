// The documents linking to one, in its rail (FR-F-14); each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { LinkedFromRail } from './linked-from.tsx'

const meta = {
  component: LinkedFromRail,
  args: {
    documents: [
      {
        id: 'd-checklist',
        title: 'Release checklist',
        icon: { kind: 'emoji', emoji: '✅' },
        collection: { id: 'c-ops', name: 'Operations' },
      },
      {
        id: 'd-runbook',
        title: 'Runbook',
        icon: null,
        collection: { id: 'c-ops', name: 'Operations' },
      },
    ],
    onClose: fn<() => void>(),
  },
} satisfies Meta<typeof LinkedFromRail>
export default meta
type Story = StoryObj<typeof meta>

export const Listed: Story = {
  name: 'AC-F-14-1 the documents linking to this one, each by its icon and title, opening it',
  play: async ({ args, canvasElement }) => {
    const rail = within(canvasElement).getByRole('complementary', { name: 'Linked from' })
    const links = within(rail).getAllByRole('link')
    await expect(links.map((each) => each.textContent)).toEqual(['Release checklist', 'Runbook'])
    await expect(links[1]).toHaveAttribute('href', '/documents/d-runbook')
    await userEvent.click(within(rail).getByRole('button', { name: 'Close panel' }))
    await expect(args.onClose).toHaveBeenCalled()
  },
}

export const None: Story = {
  name: 'no document links to this one',
  args: { documents: [] },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText('No document links to this one yet.'),
    ).toBeVisible()
  },
}
