// The account menu in each of its states; each story is also a test, with axe (decision-18).
import type { Density, Language, Theme, Titles } from '@homelab/contract/identity'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { RouterProvider } from 'react-aria-components'
import { AccountMenu } from './account-menu.tsx'

const meta = {
  component: AccountMenu,
  args: {
    me: {
      id: 'm1',
      name: 'Ada Example',
      email: 'ada@example.test',
      isAdmin: false,
      mustChangePassword: false,
      hasPassword: false,
      language: 'en',
      theme: 'device',
      titles: 'cut',
      density: 'comfortable',
    },
    onLanguage: fn<(language: Language) => void>(),
    onTheme: fn<(theme: Theme) => void>(),
    onTitles: fn<(titles: Titles) => void>(),
    onDensity: fn<(density: Density) => void>(),
    onSignOut: fn<() => void>(),
  },
} satisfies Meta<typeof AccountMenu>
export default meta
type Story = StoryObj<typeof meta>

export const Closed: Story = {}

export const Open: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Ada Example/ }))
    await expect(await screen.findByText('ada@example.test')).toBeVisible()
    // A member of the provider has no password of the system's to change (FR-A-22).
    await expect(screen.queryByRole('link', { name: 'Change your password' })).toBeNull()
    // The chosen theme is told apart by its look too, not only by its state (L-015).
    const chosen = getComputedStyle(screen.getByRole('radio', { name: 'Device' })).backgroundColor
    const other = getComputedStyle(screen.getByRole('radio', { name: 'Dark' })).backgroundColor
    await expect(chosen).not.toBe(other)
  },
}

export const ChoosingDark: Story = {
  name: 'AC-F-12-1 the member chooses the dark interface',
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Ada Example/ }))
    await userEvent.click(await screen.findByRole('radio', { name: 'Dark' }))
    await expect(args.onTheme).toHaveBeenCalledWith('dark')
  },
}

export const InItalian: Story = {
  globals: { language: 'it' },
  args: { me: { ...meta.args.me, language: 'it', theme: 'dark' } },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Ada Example/ }))
    await expect(await screen.findByRole('radio', { name: 'Scuro' })).toBeChecked()
    await expect(screen.getByRole('button', { name: 'Esci' })).toBeVisible()
  },
}

export const OpenInDark: Story = {
  globals: { theme: 'dark' },
  args: { me: { ...meta.args.me, theme: 'dark' } },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Ada Example/ }))
    await expect(await screen.findByRole('radio', { name: 'Dark' })).toBeChecked()
  },
}

export const WrappingTitles: Story = {
  name: 'AC-F-11-2 the member chooses wrapped titles',
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Ada Example/ }))
    await userEvent.click(
      await screen.findByRole('switch', { name: 'Wrap long titles in the tree' }),
    )
    await expect(args.onTitles).toHaveBeenCalledWith('wrap')
  },
}

// Where a link would take the member, kept here: the catalogue has no pages to go to.
const navigate = fn<(path: string, options: unknown) => void>()

export const ForAnAdministrator: Story = {
  decorators: [
    (Story) => (
      <RouterProvider navigate={navigate}>
        <Story />
      </RouterProvider>
    ),
  ],
  name: 'An administrator turns emoji icons on and finds the audit; other members are offered neither',
  args: {
    me: { ...meta.args.me, isAdmin: true },
    emoji: false,
    onEmoji: fn<(on: boolean) => void>(),
  },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Ada Example/ }))
    await userEvent.click(await screen.findByRole('switch', { name: 'Emoji icons for everyone' }))
    await expect(args.onEmoji).toHaveBeenCalledWith(true)
    await expect(screen.getByRole('link', { name: 'Audit' })).toHaveAttribute(
      'href',
      '/admin/audit',
    )
    await expect(screen.getByRole('link', { name: 'Members and groups' })).toHaveAttribute(
      'href',
      '/admin/members',
    )
    await expect(screen.getByRole('link', { name: 'Collections' })).toHaveAttribute(
      'href',
      '/admin/collections',
    )
    await expect(screen.getByRole('link', { name: 'About' })).toBeVisible()
    // Chosen, the menu closes: left open, it covered the page it led to (S4 step 10).
    await userEvent.click(screen.getByRole('link', { name: 'Audit' }))
    await expect(navigate).toHaveBeenCalledWith('/admin/audit', undefined)
    await expect(screen.queryByRole('dialog')).toBeNull()
  },
}

export const NoSwitchForAMember: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Ada Example/ }))
    await expect(await screen.findByRole('link', { name: 'About' })).toBeVisible()
    await expect(screen.queryByRole('switch', { name: 'Emoji icons for everyone' })).toBeNull()
    await expect(screen.queryByRole('link', { name: 'Audit' })).toBeNull()
  },
}

export const Layout: Story = {
  name: 'AC-F-10-1 the member chooses a compact or a comfortable layout beside the theme',
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Ada Example/ }))
    const layout = await screen.findByRole('radiogroup', { name: 'Layout' })
    await expect(screen.getByRole('radio', { name: 'Comfortable' })).toBeChecked()
    await userEvent.click(screen.getByRole('radio', { name: 'Compact' }))
    await expect(args.onDensity).toHaveBeenCalledWith('compact')
    await expect(layout).toBeVisible()
  },
}

export const LocalAccount: Story = {
  name: 'AC-A-22-1 a local account’s member changes their own password; a member of the provider is not offered it',
  args: { me: { ...meta.args.me, hasPassword: true } },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Ada Example/ }))
    await expect(await screen.findByRole('link', { name: 'Change your password' })).toHaveAttribute(
      'href',
      '/password',
    )
  },
}

export const InLocalMode: Story = {
  name: 'AC-G-23-2 alone in the desktop app: no public links, members and groups, personal collections, requests or signing out',
  args: {
    me: { ...meta.args.me, isAdmin: true },
    local: true,
    sharingApproval: true,
    onSharingApproval: fn<(on: boolean) => void>(),
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Ada Example/ }))
    await expect(await screen.findByRole('link', { name: 'Your agent tokens' })).toBeVisible()
    await expect(screen.getByRole('link', { name: 'Audit' })).toBeVisible()
    for (const name of [
      'Your public links',
      'Members and groups',
      'Personal collections',
      'Requests',
    ])
      await expect(screen.queryByRole('link', { name })).toBeNull()
    await expect(
      screen.queryByRole('switch', { name: 'Approve before a personal collection is made shared' }),
    ).toBeNull()
    await expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull()
  },
}
