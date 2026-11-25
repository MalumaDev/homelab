// The first-start page (FR-A-23); each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { ApiError } from '../api/api.ts'
import { FirstAdministrator, type FirstAdministratorProps } from './sign-in.tsx'

const meta = {
  component: FirstAdministrator,
  args: { needed: true, onMake: fn<FirstAdministratorProps['onMake']>() },
} satisfies Meta<typeof FirstAdministrator>
export default meta
type Story = StoryObj<typeof meta>

export const Asked: Story = {
  name: 'AC-A-23-1 the first administrator made with the code from the log',
  play: async ({ canvasElement, args }) => {
    const page = within(canvasElement)
    await userEvent.type(page.getByLabelText(/Code from the log/), 'a-code-from-the-log')
    await userEvent.type(page.getByLabelText(/Username/), 'root')
    await userEvent.type(page.getByLabelText(/^Name/), 'Root Example')
    await userEvent.type(page.getByLabelText(/^Password/), 'the first long password')
    await userEvent.click(page.getByRole('button', { name: 'Make the administrator' }))
    await expect(args.onMake).toHaveBeenCalledWith({
      code: 'a-code-from-the-log',
      username: 'root',
      name: 'Root Example',
      password: 'the first long password',
    })
  },
}

export const WrongCode: Story = {
  name: 'AC-A-23-1 another code is refused',
  args: { error: new ApiError(403, { status: 403, code: 'forbidden', requestId: 'req-1' }) },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('alert')).toHaveTextContent(
      'This is not the code from the server’s log.',
    )
  },
}

export const Made: Story = {
  name: 'AC-A-23-1 once an administrator exists, no form',
  args: { needed: false },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement)
    await expect(page.queryByRole('textbox')).toBeNull()
    await expect(page.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in')
  },
}
