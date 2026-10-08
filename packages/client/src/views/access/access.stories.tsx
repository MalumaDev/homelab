// The access screens in their states; each story is also a test, with axe (decision-18).
import type { DocumentPermissions, Role } from '@homelab/contract/content'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ReactNode } from 'react'
import { expect, fn, screen, userEvent, waitFor } from 'storybook/test'
import { ApiError } from '../../api/api.ts'
import type { Entry } from './access-editor.tsx'
import {
  AccessDialog,
  DocumentPermissionsPanel,
  InvitationsPanel,
  RolesPanel,
} from './access-dialogs.tsx'
import type { Person } from './people.ts'

const directory: readonly Person[] = [
  { kind: 'group', name: 'editors' },
  { kind: 'group', name: 'staff' },
  { kind: 'member', id: 'm1', name: 'Ada Example', email: 'ada@example.test' },
  { kind: 'member', id: 'm2', name: 'Grace Example', email: 'grace@example.test' },
]

// A search over a fixed directory, as the container does over the server's.
const useSearch = () => {
  const [query, setQuery] = useState('')
  const typed = query.trim().toLowerCase()
  return {
    query,
    onQueryChange: setQuery,
    found:
      typed === ''
        ? []
        : directory.filter(
            (person) => person.kind !== 'everyone' && person.name.toLowerCase().includes(typed),
          ),
  }
}

const Open = ({
  heading,
  children,
}: {
  readonly heading: string
  readonly children: ReactNode
}) => (
  <AccessDialog heading={heading} isOpen onClose={() => undefined}>
    {children}
  </AccessDialog>
)

const everyoneReads: Entry<Role['right']> = { person: { kind: 'everyone' }, level: 'read' }

const Roles = ({
  canChange,
  onSave,
}: {
  readonly canChange: boolean
  readonly onSave: (roles: readonly Role[]) => void
}) => (
  <Open heading="People in Handbook">
    <RolesPanel
      entries={[
        everyoneReads,
        { person: { kind: 'member', id: 'm2', name: 'Grace Example' }, level: 'admin' },
      ]}
      canChange={canChange}
      search={useSearch()}
      onClose={() => undefined}
      onSave={onSave}
    />
  </Open>
)

const meta = {
  component: Roles,
  args: { canChange: true, onSave: fn<(roles: readonly Role[]) => void>() },
} satisfies Meta<typeof Roles>
export default meta
type Story = StoryObj<typeof meta>

export const RolesForAnAdministrator: Story = {
  name: 'AC-A-07-2 a collection administrator gives a group a role and saves',
  play: async ({ args }) => {
    await userEvent.type(
      await screen.findByRole('combobox', { name: 'Add people or groups' }),
      'edi',
    )
    await userEvent.click(await screen.findByRole('option', { name: /editors/ }))
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Access for editors' }),
      'edit',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Remove Grace Example' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    await expect(args.onSave).toHaveBeenCalledWith([
      { right: 'read', subject: { kind: 'everyone' } },
      { right: 'edit', subject: { kind: 'group', name: 'editors' } },
    ])
  },
}

export const RolesForAReader: Story = {
  name: 'AC-A-13-1 a reader sees who has access and no control to change it',
  args: { canChange: false },
  play: async () => {
    await expect(await screen.findByText('Grace Example')).toBeVisible()
    await expect(screen.queryByRole('combobox')).toBeNull()
    await expect(screen.queryByRole('button', { name: /Remove/ })).toBeNull()
    await expect(screen.queryByRole('button', { name: 'Save' })).toBeNull()
  },
}

const Permissions = ({
  onSave,
  error,
}: {
  readonly onSave: (permissions: DocumentPermissions) => void
  readonly error?: unknown
}) => (
  <Open heading="Who can read and edit Setup">
    <DocumentPermissionsPanel
      read={null}
      edit={null}
      canChange
      search={useSearch()}
      onClose={() => undefined}
      onSave={onSave}
      {...(error === undefined ? {} : { error })}
    />
  </Open>
)

export const DocumentNarrowed: StoryObj<typeof Permissions> = {
  name: 'AC-A-12-1 an editor narrows who reads a document, naming someone first',
  render: (args) => <Permissions {...args} />,
  args: { onSave: fn<(permissions: DocumentPermissions) => void>() },
  play: async ({ args }) => {
    const [onlyReaders] = await screen.findAllByText('Only these people and groups')
    if (onlyReaders !== undefined) await userEvent.click(onlyReaders)
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    await expect(
      await screen.findByText(
        'Add someone to each list you narrow, or keep it as the level above.',
      ),
    ).toBeVisible()
    await expect(args.onSave).not.toHaveBeenCalled()
    await userEvent.type(screen.getByRole('combobox', { name: 'Add people or groups' }), 'ada')
    await userEvent.click(await screen.findByRole('option', { name: /Ada Example/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    await expect(args.onSave).toHaveBeenCalledWith({
      read: [{ kind: 'member', id: 'm1' }],
      edit: null,
    })
  },
}

export const DocumentWidened: StoryObj<typeof Permissions> = {
  name: 'AC-A-09-1 a setting the server refuses as wider than its parent says why',
  render: (args) => <Permissions {...args} />,
  args: {
    onSave: fn<(permissions: DocumentPermissions) => void>(),
    error: new ApiError(400, { status: 400, code: 'bad_request', violations: [], requestId: 'r1' }),
  },
  play: async () => {
    await waitFor(async () =>
      expect(
        screen.getByText('This would give someone more than the level above gives them.'),
      ).toBeVisible(),
    )
  },
}

const Invitations = ({
  canChange,
  onInvite,
}: {
  readonly canChange: boolean
  readonly onInvite: (person: Person, level: 'read' | 'edit') => void
}) => (
  <Open heading="Invite to Recipes">
    <InvitationsPanel
      entries={[
        {
          person: { kind: 'member', id: 'm2', name: 'Grace Example' },
          level: 'read',
          note: 'Waiting for an answer',
        },
        { person: { kind: 'group', name: 'staff' }, level: 'edit', note: 'In at once' },
      ]}
      canChange={canChange}
      search={useSearch()}
      onInvite={onInvite}
      onWithdraw={() => undefined}
      onClose={() => undefined}
    />
  </Open>
)

export const InvitationsOfTheOwner: StoryObj<typeof Invitations> = {
  name: 'AC-A-19-1 the owner sees who was invited and invites someone',
  render: (args) => <Invitations {...args} />,
  args: { canChange: true, onInvite: fn<(person: Person, level: 'read' | 'edit') => void>() },
  play: async ({ args }) => {
    await expect(await screen.findByText('Waiting for an answer')).toBeVisible()
    await userEvent.type(screen.getByRole('combobox', { name: 'Add people or groups' }), 'ada')
    await userEvent.click(await screen.findByRole('option', { name: /Ada Example/ }))
    await expect(args.onInvite).toHaveBeenCalledWith(
      { kind: 'member', id: 'm1', name: 'Ada Example', email: 'ada@example.test' },
      'read',
    )
  },
}
