// Binding a git collection, and the secret shown once (FR-G-01); each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, within } from 'storybook/test'
import type { BindingDraft } from './binding-data.ts'
import { BindingForm } from './binding-form.tsx'

const meta = {
  component: BindingForm,
  args: {
    heading: 'Connect “Handbook” to git',
    isOpen: true,
    onClose: fn<() => void>(),
    credentials: [
      {
        id: 't-ci',
        name: 'CI token',
        kind: 'token',
        user: null,
        owner: { id: 'm-ada', name: 'Ada Example' },
        mine: true,
        sharing: { members: [], groups: [] },
        usedBy: [],
        createdAt: '2026-11-21T09:00:00Z',
      },
    ],
    isSaving: false,
    onSave: fn<(draft: BindingDraft) => void>(),
  },
} satisfies Meta<typeof BindingForm>
export default meta
type Story = StoryObj<typeof meta>

export const Connect: Story = {
  name: 'AC-G-01-2 a collection connected to a repository with a credential of one’s own, docs and main by default',
  play: async ({ args }) => {
    const dialog = await screen.findByRole('dialog')
    await userEvent.type(
      within(dialog).getByLabelText(/Repository address/),
      'https://git.example.test/ada/notes.git',
    )
    await userEvent.click(within(dialog).getByRole('button', { name: /Credential/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'HTTPS token “CI token”' }))
    await userEvent.click(within(dialog).getByRole('button', { name: 'Connect' }))
    await expect(args.onSave).toHaveBeenCalledWith({
      address: 'https://git.example.test/ada/notes.git',
      branch: 'main',
      folder: 'docs',
      credentialId: 't-ci',
      perMember: false,
      agentFiles: false,
    })
  },
}

export const AgentFiles: Story = {
  name: 'AC-G-15-1 the agents’ files asked for, off by default, saying no secret is written',
  play: async ({ args }) => {
    const dialog = await screen.findByRole('dialog')
    const option = within(dialog).getByRole('checkbox', {
      name: /Write an MCP configuration and instructions for agents beside the documents/,
    })
    await expect(option).not.toBeChecked()
    await expect(within(dialog).getByText(/never a token/)).toBeVisible()
    await userEvent.type(
      within(dialog).getByLabelText(/Repository address/),
      'https://git.example.test/ada/notes.git',
    )
    await userEvent.click(within(dialog).getByRole('button', { name: /Credential/ }))
    await userEvent.click(await screen.findByRole('option', { name: 'HTTPS token “CI token”' }))
    await userEvent.click(option)
    await userEvent.click(within(dialog).getByRole('button', { name: 'Connect' }))
    await expect(args.onSave).toHaveBeenLastCalledWith(
      expect.objectContaining({ agentFiles: true }),
    )
  },
}

export const NoCredential: Story = {
  name: 'no credential to use: told to add one first',
  args: { credentials: [] },
  play: async () => {
    const dialog = await screen.findByRole('dialog')
    await expect(within(dialog).getByText(/You have no credential you can use/)).toBeVisible()
    await expect(within(dialog).getByRole('button', { name: 'Connect' })).toBeDisabled()
  },
}

export const Made: Story = {
  name: 'connected: the webhook’s address and secret shown this once',
  args: {
    made: {
      hookAddress: 'https://kb.example.test/api/git/hooks/b-handbook',
      hookSecret: 'synthetic-secret-for-the-catalogue',
    },
  },
  play: async () => {
    const dialog = await screen.findByRole('dialog')
    await expect(within(dialog).getByText('synthetic-secret-for-the-catalogue')).toBeVisible()
    await expect(
      within(dialog).getByText('https://kb.example.test/api/git/hooks/b-handbook'),
    ).toBeVisible()
  },
}

export const Settings: Story = {
  name: 'an existing binding’s settings, removable',
  args: {
    heading: 'Git binding of “Handbook”',
    initial: {
      address: 'https://git.example.test/team/handbook.git',
      branch: 'main',
      folder: 'docs',
      credentialId: '',
      perMember: true,
      agentFiles: true,
    },
    onRemove: fn<() => void>(),
  },
  play: async ({ args }) => {
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Remove the binding' }))
    await expect(args.onRemove).toHaveBeenCalled()
  },
}
