// A collection of this computer moved onto a server (FR-G-27); each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent } from 'storybook/test'
import { MoveCollection } from './move-collection.tsx'

const meta = {
  component: MoveCollection,
  args: {
    collections: [{ id: 'c-notes', name: 'Notes' }],
    connections: [{ id: 'c-team', name: 'Team', url: 'https://kb.example.test' }],
    targets: { collections: [{ id: 'r-handbook', name: 'Handbook' }] },
    onServer: fn<(connectionId: string) => void>(),
    onSignIn: fn<(connectionId: string) => void>(),
    onMove: fn<(collectionId: string, connectionId: string, targetId: string) => void>(),
  },
} satisfies Meta<typeof MoveCollection>
export default meta
type Story = StoryObj<typeof meta>

export const Moving: Story = {
  name: 'AC-G-27-1 a collection moved into a server’s collection, told first what stays behind',
  play: async ({ args, canvas }) => {
    await userEvent.selectOptions(canvas.getByLabelText('Collection on this computer'), 'c-notes')
    await userEvent.selectOptions(canvas.getByLabelText('Server'), 'c-team')
    await expect(args.onServer).toHaveBeenCalledWith('c-team')
    await userEvent.selectOptions(canvas.getByLabelText('Into its collection'), 'r-handbook')
    await userEvent.click(canvas.getByRole('button', { name: 'Move…' }))
    await expect(await screen.findByText(/history, comments and audit stay behind/)).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Move' }))
    await expect(args.onMove).toHaveBeenCalledWith('c-notes', 'c-team', 'r-handbook')
  },
}

export const SignInFirst: Story = {
  name: 'a server not signed in to yet: told to sign in there first',
  args: { targets: { signIn: true } },
  play: async ({ args, canvas }) => {
    await userEvent.selectOptions(canvas.getByLabelText('Server'), 'c-team')
    await expect(canvas.getByRole('alert')).toHaveTextContent('Sign in to Team first')
    await userEvent.click(canvas.getByRole('button', { name: 'Open Team' }))
    await expect(args.onSignIn).toHaveBeenCalledWith('c-team')
  },
}

export const Moved: Story = {
  args: {
    collections: [],
    moved: { name: 'Notes', url: 'https://kb.example.test/collections/r-handbook' },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/is on the server now, and read-only here/)).toBeVisible()
  },
}

export const InItalian: Story = {
  globals: { language: 'it' },
}
