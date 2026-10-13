// A change from outside a git collection that touched words a member also changed: the notice over the
// document and the merge editor beside it, in the states of decision-25 point 11 and the prototype's
// "Review the difference"; each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import type { OverlapChoice } from './editor/overlap.ts'
import { MergePanel, OverlapNotice } from './overlaps.tsx'

const said = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] })

const meta = {
  component: OverlapNotice,
  args: { count: 1, onResolve: fn<() => void>() },
} satisfies Meta<typeof OverlapNotice>
export default meta
type Story = StoryObj<typeof meta>

export const Notice: Story = {
  name: 'AC-C-06-1 the member is told a change from outside touched the words they changed',
  play: async ({ args, canvas }) => {
    const notice = canvas.getByRole('alert')
    await expect(notice).toHaveTextContent(/changed outside homelab/)
    await expect(notice).toHaveTextContent(/Both versions are kept/)
    await userEvent.click(within(notice).getByRole('button', { name: 'Resolve' }))
    await expect(args.onResolve).toHaveBeenCalled()
  },
}

export const Several: Story = {
  args: { count: 3 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent(/3 paragraphs/)
  },
}

export const Panel: StoryObj<typeof MergePanel> = {
  name: 'AC-C-06-1 the merge editor shows before, theirs and yours with the words changed, and four choices',
  render: (args) => <MergePanel {...args} />,
  args: {
    overlap: {
      base: [said('Restart the service now.')],
      ours: [said('Restart the service today.')],
      theirs: [said('Restart the web service tomorrow.')],
    },
    onChoose: fn<(choice: OverlapChoice) => void>(),
    onClose: fn<() => void>(),
  },
  play: async ({ args, canvas }) => {
    const panel = canvas.getByRole('region', { name: 'Resolve the overlap' })
    const before = within(panel).getByRole('group', { name: 'Before' })
    const theirs = within(panel).getByRole('group', { name: 'Changed outside' })
    const ours = within(panel).getByRole('group', { name: 'Yours' })
    await expect(before).toHaveTextContent('Restart the service now.')
    await expect(theirs.querySelector('ins')).toHaveTextContent('web')
    await expect(theirs.querySelector('del')).toHaveTextContent('now.')
    await expect(ours.querySelector('ins')).toHaveTextContent('today.')
    for (const [name, choice] of [
      ['Keep yours', 'ours'],
      ['Keep theirs', 'theirs'],
      ['Keep both', 'both'],
      ['Edit in the text', 'by-hand'],
    ] as const) {
      await userEvent.click(within(panel).getByRole('button', { name }))
      await expect(args.onChoose).toHaveBeenLastCalledWith(choice)
    }
    await userEvent.click(within(panel).getByRole('button', { name: 'Close' }))
    await expect(args.onClose).toHaveBeenCalled()
  },
}
