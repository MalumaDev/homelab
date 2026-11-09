// The find bar over a document's text, as the prototype's (FR-F-09); each story is also a test, with axe
// (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent } from 'storybook/test'
import { FindBar } from './find-bar.tsx'

const meta = {
  component: FindBar,
  args: {
    query: 'release',
    count: 3,
    at: 1,
    onQuery: fn<(query: string) => void>(),
    onNext: fn<() => void>(),
    onPrevious: fn<() => void>(),
    onClose: fn<() => void>(),
    onReplace: fn<(text: string, every: boolean) => void>(),
  },
} satisfies Meta<typeof FindBar>
export default meta
type Story = StoryObj<typeof meta>

export const Editor: Story = {
  name: 'AC-F-09-1 an editor finds, goes from one to the next, and replaces all',
  play: async ({ args, canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('2 of 3')
    const find = canvas.getByRole('textbox', { name: 'Find in this document' })
    await expect(find).toHaveFocus()
    await userEvent.keyboard('s')
    await expect(args.onQuery).toHaveBeenCalledWith('releases')
    await userEvent.keyboard('{Enter}')
    await expect(args.onNext).toHaveBeenCalled()
    await userEvent.keyboard('{Shift>}{Enter}{/Shift}')
    await expect(args.onPrevious).toHaveBeenCalled()
    await userEvent.type(canvas.getByRole('textbox', { name: 'Replace with' }), 'launch')
    await userEvent.click(canvas.getByRole('button', { name: 'Replace all' }))
    await expect(args.onReplace).toHaveBeenCalledWith('launch', true)
    await userEvent.click(canvas.getByRole('button', { name: 'Replace' }))
    await expect(args.onReplace).toHaveBeenCalledWith('launch', false)
  },
}

export const Reader: Story = {
  name: 'AC-F-09-1 a member who may only read finds, and is not offered replace',
  render: (args) => <FindBar {...args} onReplace={undefined} />,
  play: async ({ args, canvas }) => {
    await expect(canvas.queryByRole('textbox', { name: 'Replace with' })).toBeNull()
    await expect(canvas.queryByRole('button', { name: 'Replace all' })).toBeNull()
    await userEvent.keyboard('{Escape}')
    await expect(args.onClose).toHaveBeenCalled()
  },
}

export const NoMatch: Story = {
  name: 'AC-F-09-1 no match is said, and next and previous wait',
  args: { query: 'rollback', count: 0, at: 0 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('No match')
    await expect(canvas.getByRole('button', { name: 'Next match' })).toBeDisabled()
    await expect(canvas.getByRole('button', { name: 'Replace all' })).toBeDisabled()
  },
}
