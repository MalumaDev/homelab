// The desktop app's connections (FR-G-26); each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, within } from 'storybook/test'
import { Connections } from './connections.tsx'

const meta = {
  component: Connections,
  args: {
    connections: [
      { id: 'c-team', name: 'Team handbook', url: 'https://kb.example.test' },
      { id: 'c-lab', name: 'Home lab', url: 'http://192.0.2.10:8080' },
    ],
    onAdd: fn<(name: string, url: string) => void>(),
    onRename: fn<(id: string, name: string) => void>(),
    onRemove: fn<(id: string) => void>(),
    onOpen: fn<(id: string) => void>(),
  },
} satisfies Meta<typeof Connections>
export default meta
type Story = StoryObj<typeof meta>

export const Listed: Story = {
  name: 'AC-G-26-1 this computer and each server, opened from here',
  play: async ({ args, canvas }) => {
    await expect(canvas.getByText('This computer')).toBeVisible()
    await expect(canvas.getByText('https://kb.example.test')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Open Team handbook' }))
    await expect(args.onOpen).toHaveBeenCalledWith('c-team')
    await userEvent.click(canvas.getByRole('button', { name: 'Open This computer' }))
    await expect(args.onOpen).toHaveBeenCalledWith('local')
    await expect(canvas.queryByRole('button', { name: 'Remove This computer' })).toBeNull()
  },
}

export const Added: Story = {
  name: 'AC-G-26-1 a server added by its name and address',
  play: async ({ args, canvas }) => {
    await userEvent.type(canvas.getByLabelText('Name'), 'Docs')
    await userEvent.type(canvas.getByLabelText('Address'), 'https://docs.example.test')
    await userEvent.click(canvas.getByRole('button', { name: 'Add' }))
    await expect(args.onAdd).toHaveBeenCalledWith('Docs', 'https://docs.example.test')
  },
}

export const Renamed: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Rename Home lab' }))
    const dialog = within(await screen.findByRole('dialog'))
    const name = dialog.getByRole('textbox', { name: 'Name' })
    await userEvent.clear(name)
    await userEvent.type(name, 'Lab')
    await userEvent.click(dialog.getByRole('button', { name: 'Rename' }))
    await expect(args.onRename).toHaveBeenCalledWith('c-lab', 'Lab')
  },
}

export const Removed: Story = {
  name: 'AC-G-26-1 a server removed, told that what the app kept for it goes',
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Remove Team handbook' }))
    await expect(await screen.findByText(/its sign-in included/)).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
    await expect(args.onRemove).toHaveBeenCalledWith('c-team')
  },
}

export const PortChanged: Story = {
  name: 'AC-G-24-2 the address agents reach this computer at, and its port changed',
  args: { port: 41780, onPort: fn<(port: number) => void>() },
  play: async ({ args, canvas }) => {
    await expect(canvas.getByText('http://127.0.0.1:41780')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Change port' }))
    const dialog = within(await screen.findByRole('dialog'))
    const port = dialog.getByRole('spinbutton', { name: 'Port' })
    await userEvent.clear(port)
    await userEvent.type(port, '41800')
    await userEvent.click(dialog.getByRole('button', { name: 'Change port' }))
    await expect(args.onPort).toHaveBeenCalledWith(41800)
  },
}

export const InItalian: Story = {
  globals: { language: 'it' },
}
