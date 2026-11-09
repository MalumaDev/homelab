// A document's outline and its previous and next sibling, as the prototype shows them (FR-F-07); each story is
// also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { OutlineRail, PreviousNext } from './outline.tsx'

const meta = {
  component: OutlineRail,
  args: {
    headings: [
      { level: 2, text: 'Before tagging', at: 10 },
      { level: 2, text: 'Steps', at: 40 },
      { level: 3, text: 'If something goes wrong', at: 90 },
    ],
    reading: 1,
    onGo: fn<(at: number) => void>(),
    onClose: fn<() => void>(),
  },
} satisfies Meta<typeof OutlineRail>
export default meta
type Story = StoryObj<typeof meta>

export const Outline: Story = {
  name: 'AC-F-07-1 the headings in their order; choosing one goes to it',
  play: async ({ args, canvasElement }) => {
    const rail = within(canvasElement).getByRole('complementary', { name: 'Outline' })
    const headings = within(rail).getAllByRole('button', { name: /^(?!Close)/ })
    await expect(headings.map((each) => each.textContent)).toEqual([
      'Before tagging',
      'Steps',
      'If something goes wrong',
    ])
    await userEvent.click(within(rail).getByRole('button', { name: 'If something goes wrong' }))
    await expect(args.onGo).toHaveBeenCalledWith(90)
  },
}

export const Reading: Story = {
  name: 'AC-F-07-2 the heading being read is marked',
  play: async ({ canvasElement }) => {
    const rail = within(canvasElement).getByRole('complementary', { name: 'Outline' })
    await expect(within(rail).getByRole('button', { name: 'Steps' })).toHaveAttribute(
      'aria-current',
      'location',
    )
    await expect(within(rail).getByRole('button', { name: 'Before tagging' })).not.toHaveAttribute(
      'aria-current',
    )
  },
}

export const NoHeadings: Story = {
  name: 'a document without headings says so',
  args: { headings: [] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Headings in the text appear here.')).toBeVisible()
  },
}

export const Siblings: Story = {
  name: 'AC-F-07-1 the previous and next sibling',
  render: () => (
    <PreviousNext
      previous={{ id: 'a', title: 'Before the release' }}
      next={{ id: 'c', title: 'After the release, every follow-up the team agreed to do' }}
    />
  ),
  play: async ({ canvasElement }) => {
    const nav = within(canvasElement).getByRole('navigation', { name: 'Previous and next' })
    await expect(
      within(nav).getByRole('link', { name: /Previous.*Before the release/ }),
    ).toHaveAttribute('href', '/documents/a')
    await expect(
      within(nav).getByRole('link', { name: /Next.*After the release/ }),
    ).toHaveAttribute('href', '/documents/c')
  },
}

export const FirstSibling: Story = {
  name: 'the first sibling has only a next',
  render: () => <PreviousNext next={{ id: 'b', title: 'Steps' }} />,
  play: async ({ canvasElement }) => {
    const nav = within(canvasElement).getByRole('navigation', { name: 'Previous and next' })
    await expect(within(nav).getAllByRole('link')).toHaveLength(1)
  },
}
