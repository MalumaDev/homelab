// The change of a temporary password, asked before anything else (FR-A-22); each story is also a test, with
// axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { ApiError } from '../api/api.ts'
import { PasswordChange, type PasswordChangeProps } from './sign-in.tsx'

const meta = {
  component: PasswordChange,
  args: { onChange: fn<PasswordChangeProps['onChange']>() },
} satisfies Meta<typeof PasswordChange>
export default meta
type Story = StoryObj<typeof meta>

export const Asked: Story = {
  name: 'AC-A-22-2 a temporary password changed before anything else',
  args: { onSignOut: fn<() => void>() },
  play: async ({ canvasElement, args }) => {
    const page = within(canvasElement)
    await userEvent.type(page.getByLabelText(/Temporary password/), 'a new temporary one')
    await userEvent.type(page.getByLabelText(/New password/), 'chosen by nina again')
    await userEvent.click(page.getByRole('button', { name: 'Save the password' }))
    await expect(args.onChange).toHaveBeenCalledWith({
      current: 'a new temporary one',
      password: 'chosen by nina again',
    })
  },
}

export const WrongCurrent: Story = {
  name: 'AC-A-22-1 a wrong temporary password is refused',
  args: {
    onSignOut: fn<() => void>(),
    error: new ApiError(403, { status: 403, code: 'forbidden', requestId: 'req-1' }),
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('alert')).toHaveTextContent(
      'The temporary password is wrong.',
    )
  },
}

export const OwnChoice: Story = {
  name: 'AC-A-22-1 a member changes their own password by giving the current one',
  args: { done: true },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement)
    await expect(page.getByLabelText(/Current password/)).toBeVisible()
    await expect(page.queryByRole('button', { name: 'Sign out' })).toBeNull()
    await expect(page.getByText('Password changed.')).toBeVisible()
  },
}
