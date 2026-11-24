// The page shown once signed out (FR-A-05, FR-G-19); each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, within } from 'storybook/test'
import { SignedOut } from './signed-out.tsx'

const meta = { component: SignedOut } satisfies Meta<typeof SignedOut>
export default meta
type Story = StoryObj<typeof meta>

export const Shown: Story = {
  name: 'signed out, with the way back in through the provider’s login',
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole('link', { name: 'Sign in again' }),
    ).toHaveAttribute('href', '/auth/login?prompt=login')
  },
}
