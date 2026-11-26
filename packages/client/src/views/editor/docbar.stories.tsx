// The bar above a document: whether what was typed is saved, and who else is here (FR-C-04, FR-C-05,
// FR-C-12); each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent } from 'storybook/test'
import { DocBar } from './docbar.tsx'
import { PeopleProvider, type ShowPerson } from '../person-card.tsx'

const meta = {
  component: DocBar,
  args: { status: 'saved', others: [] },
} satisfies Meta<typeof DocBar>
export default meta
type Story = StoryObj<typeof meta>

export const Saved: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Saved')
  },
}

export const Saving: Story = {
  args: { status: 'saving' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Saving…')
  },
}

export const Opening: Story = {
  name: 'AC-C-09-3 while the document opens, the bar says so, not read-only',
  args: { status: 'opening' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Opening…')
  },
}

export const ReadOnly: Story = {
  args: { status: 'read-only' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Read-only')
  },
}

export const EditRightGone: Story = {
  name: 'AC-C-12-1 an editor whose right was taken away is told, and what they type is not kept',
  args: { status: 'no-longer-editable' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'You can no longer edit this document: what you typed since was not saved.',
    )
  },
}

export const Offline: Story = {
  args: { status: 'offline' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Offline: reconnecting…')
  },
}

export const Others: Story = {
  name: 'AC-C-04-1 who else is here, an agent marked as one',
  args: {
    others: [
      { id: 1, memberId: 'm-grace', name: 'Grace Example', agent: false },
      { id: 2, memberId: 'm-bot', name: 'Release bot', agent: true },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Also here: Grace Example, Release bot (agent)')).toBeVisible()
  },
}

const showPerson = fn<ShowPerson>()

export const OthersCards: Story = {
  name: 'AC-E-15-1 each face of those present opens their card, each a target of its own',
  args: {
    others: [
      { id: 1, memberId: 'm-grace', name: 'Grace Example', agent: false },
      { id: 2, memberId: 'm-bot', name: 'Release bot', agent: true },
    ],
  },
  render: (args) => (
    <PeopleProvider value={showPerson}>
      <DocBar {...args} />
    </PeopleProvider>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Details: Grace Example' }))
    await expect(showPerson).toHaveBeenLastCalledWith('m-grace', expect.anything())
    await userEvent.click(canvas.getByRole('button', { name: 'Details: Release bot' }))
    await expect(showPerson).toHaveBeenLastCalledWith('m-bot', expect.anything(), 'Release bot')
  },
}

export const CheckNow: Story = {
  name: 'In a git collection, the bar checks for changes made outside now, and says it is checking',
  args: { check: { onCheck: fn<() => void>(), checking: false } },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Check for updates now' }))
    await expect(args.check?.onCheck).toHaveBeenCalled()
  },
}

export const Checking: Story = {
  args: { check: { onCheck: fn<() => void>(), checking: true } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Checking…' })).toBeDisabled()
  },
}

export const OutlineAndComments: Story = {
  name: 'AC-F-07-1 the bar opens the outline beside the comments',
  args: {
    outline: { open: false, onToggle: fn<(open: boolean) => void>() },
    comments: { count: 2, open: false, onToggle: fn<(open: boolean) => void>() },
  },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Outline' }))
    await expect(args.outline?.onToggle).toHaveBeenCalledWith(true)
    await expect(canvas.getByRole('button', { name: 'Comments 2' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  },
}

export const FindOutlineAndComments: Story = {
  name: 'AC-F-09-1 the bar opens the find bar before the outline and the comments',
  args: {
    find: { open: false, onToggle: fn<(open: boolean) => void>() },
    outline: { open: false, onToggle: fn<(open: boolean) => void>() },
    comments: { count: 2, open: false, onToggle: fn<(open: boolean) => void>() },
  },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Find' }))
    await expect(args.find?.onToggle).toHaveBeenCalledWith(true)
  },
}

export const LinkedFrom: Story = {
  name: 'AC-F-14-1 the bar opens the documents linking to this one, with how many there are',
  args: {
    outline: { open: false, onToggle: fn<(open: boolean) => void>() },
    linked: { count: 2, open: false, onToggle: fn<(open: boolean) => void>() },
    comments: { count: 0, open: false, onToggle: fn<(open: boolean) => void>() },
  },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Linked from 2' }))
    await expect(args.linked?.onToggle).toHaveBeenCalledWith(true)
  },
}
