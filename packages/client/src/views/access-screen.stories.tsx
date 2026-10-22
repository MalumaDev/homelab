// What a member sees for a document they may not read, or one that does not exist (FR-A-14, FR-A-11): the note
// with how many characters are left, Ask for access, and the answer once sent; each story is also a test, with
// axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent } from 'storybook/test'
import { AccessScreen } from './access-screen.tsx'

const meta = {
  component: AccessScreen,
  args: { asked: false, onAsk: fn<(note: string) => void>() },
} satisfies Meta<typeof AccessScreen>
export default meta
type Story = StoryObj<typeof meta>

export const Ask: Story = {
  name: 'AC-A-14-1 AC-A-14-3 no title shown; a note, its characters counted, and the request sent',
  play: async ({ canvas, args }) => {
    await expect(
      canvas.getByRole('heading', { name: 'You need access to this document' }),
    ).toBeVisible()
    const note = canvas.getByRole('textbox', { name: 'Note (optional)' })
    await expect(canvas.getByText('200 characters left')).toBeVisible()
    await userEvent.type(note, 'For the release review.')
    await expect(canvas.getByText('177 characters left')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Ask for access' }))
    await expect(args.onAsk).toHaveBeenCalledWith('For the release review.')
  },
}

export const NoteAtItsLimit: Story = {
  name: 'AC-A-14-2 a note stops at 200 characters',
  play: async ({ canvas }) => {
    const note = canvas.getByRole('textbox', { name: 'Note (optional)' })
    await userEvent.click(note)
    await userEvent.paste('x'.repeat(250))
    await expect(note).toHaveValue('x'.repeat(200))
    await expect(canvas.getByText('0 characters left')).toBeVisible()
  },
}

export const Sent: Story = {
  args: { asked: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Request sent. You will be notified when access is granted.',
    )
    await expect(canvas.queryByRole('button', { name: 'Ask for access' })).toBeNull()
  },
}
