// The sign-in page and the one shown once signed out (FR-A-01, FR-A-02, FR-A-05, FR-G-19); each story is also a
// test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { ApiError } from '../api/api.ts'
import { SignIn, type SignInProps } from './sign-in.tsx'

const meta = {
  component: SignIn,
  args: { password: false, onSignIn: fn<SignInProps['onSignIn']>() },
} satisfies Meta<typeof SignIn>
export default meta
type Story = StoryObj<typeof meta>

export const SignedOut: Story = {
  name: 'AC-A-01-2 signed out, the provider the only way: back in through its login',
  args: { signedOut: true, provider: '/auth/login?prompt=login' },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement)
    await expect(page.getByRole('link', { name: 'Sign in again' })).toHaveAttribute(
      'href',
      '/auth/login?prompt=login',
    )
    await expect(page.queryByLabelText('Password')).toBeNull()
  },
}

export const BothWays: Story = {
  name: 'AC-A-02-2 both ways on: the password form and the provider',
  args: { provider: '/auth/login?returnTo=%2F', password: true },
  play: async ({ canvasElement, args }) => {
    const page = within(canvasElement)
    await expect(page.getByRole('link', { name: 'Sign in with the team’s provider' })).toBeVisible()
    await userEvent.type(page.getByLabelText(/Username/), 'nina')
    await userEvent.type(page.getByLabelText(/^Password/), 'her own long password')
    await userEvent.click(page.getByRole('button', { name: 'Sign in' }))
    await expect(args.onSignIn).toHaveBeenCalledWith({
      username: 'nina',
      password: 'her own long password',
    })
  },
}

export const LocalOnly: Story = {
  name: 'AC-A-01-2 local accounts only: no provider; the first start offered while no administrator exists',
  args: { password: true, setup: true },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement)
    await expect(page.queryByRole('link', { name: /provider/ })).toBeNull()
    await expect(
      page.getByRole('link', { name: 'First start: make the first administrator' }),
    ).toHaveAttribute('href', '/setup')
  },
}

export const Refused: Story = {
  name: 'AC-A-24-1 a refusal says the same whatever its reason',
  args: {
    password: true,
    error: new ApiError(401, { status: 401, code: 'unauthorized', requestId: 'req-1' }),
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('alert')).toHaveTextContent(
      'The username or the password is wrong, or the account is paused or disabled.',
    )
  },
}
