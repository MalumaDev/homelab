// The administration's Members and groups page (FR-G-11); each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, within } from 'storybook/test'
import { ApiError } from '../api/api.ts'
import { AdminMembers, type AccountActions } from './admin-members.tsx'

const now = new Date('2026-11-24T10:00:00Z')

const meta = {
  component: AdminMembers,
  args: {
    listed: {
      members: [
        {
          id: 'm-ada',
          name: 'Ada Example',
          email: 'ada@example.test',
          groups: ['staff'],
          lastSignInAt: '2026-11-24T09:00:00Z',
          isAdmin: false,
          account: null,
        },
        {
          id: 'm-grace',
          name: 'Grace Example',
          email: 'grace@example.test',
          groups: ['kb-admins', 'staff'],
          lastSignInAt: '2026-11-23T10:00:00Z',
          isAdmin: true,
          account: null,
        },
        {
          id: 'm-dora',
          name: 'Dóra Example',
          email: null,
          groups: ['editors', 'staff'],
          lastSignInAt: '2026-11-20T10:00:00Z',
          isAdmin: false,
          account: null,
        },
      ],
      groups: [
        { name: 'editors', members: ['Dóra Example'] },
        { name: 'kb-admins', members: ['Grace Example'] },
        { name: 'staff', members: ['Ada Example', 'Grace Example', 'Dóra Example'] },
      ],
    },
    now,
  },
} satisfies Meta<typeof AdminMembers>
export default meta
type Story = StoryObj<typeof meta>

export const Listed: Story = {
  name: 'AC-G-11-1 each member with the groups last reported and their last sign-in, the groups counted, nothing to change',
  play: async ({ canvasElement }) => {
    const page = within(canvasElement)
    await expect(page.getByText(/managed at the identity provider/)).toBeVisible()
    const rows = page.getAllByRole('row')
    await expect(rows).toHaveLength(4)
    await expect(rows[2]).toHaveTextContent('Grace Example')
    await expect(rows[2]).toHaveTextContent('Administrator')
    await expect(rows[2]).toHaveTextContent('kb-admins, staff')
    await expect(page.getByText('staff · 3 members')).toBeVisible()
    // Read only: no button and no field but the search.
    await expect(page.queryAllByRole('button')).toHaveLength(0)
    await expect(page.getAllByRole('searchbox')).toHaveLength(1)
  },
}

export const Searched: Story = {
  name: 'members found by name, e-mail or group, accents aside, by keyboard',
  play: async ({ canvasElement }) => {
    const page = within(canvasElement)
    await userEvent.tab()
    await expect(page.getByRole('searchbox', { name: 'Search members' })).toHaveFocus()
    await userEvent.keyboard('dora')
    await expect(page.getAllByRole('row')).toHaveLength(2)
    await expect(page.getByRole('row', { name: /Dóra Example/ })).toBeVisible()
    await userEvent.clear(page.getByRole('searchbox'))
    await userEvent.keyboard('editors')
    await expect(page.getAllByRole('row')).toHaveLength(2)
    await userEvent.clear(page.getByRole('searchbox'))
    await userEvent.keyboard('nobody')
    await expect(page.getByText('No member matches.')).toBeVisible()
  },
}

const nina = {
  id: 'm-nina',
  name: 'Nina Example',
  email: null,
  groups: ['editors'],
  lastSignInAt: '2026-11-24T08:00:00Z',
  isAdmin: false,
  account: { username: 'nina', disabled: false, paused: true },
}

export const Accounts: Story = {
  name: 'AC-A-21-1 AC-A-21-2 AC-A-22-2 an administrator makes a local account with groups offered and typed, edits it, sets a temporary password and disables it',
  args: {
    listed: {
      members: [...meta.args.listed.members, nina],
      groups: meta.args.listed.groups,
    },
    accounts: {
      onMake: fn<AccountActions['onMake']>(async () => Promise.resolve()),
      onChange: fn<AccountActions['onChange']>(async () => Promise.resolve()),
      onDisabled: fn<AccountActions['onDisabled']>(async () => Promise.resolve()),
      onTemporary: fn<AccountActions['onTemporary']>(async () => Promise.resolve()),
    },
  },
  play: async ({ canvasElement, args }) => {
    const page = within(canvasElement)
    await expect(page.getByText(/Local accounts are managed here/)).toBeVisible()
    const row = within(page.getByRole('row', { name: /Nina Example/ }))
    await expect(row.getByText('nina')).toBeVisible()
    await expect(row.getByText('Paused')).toBeVisible()
    await expect(page.getByRole('row', { name: /Ada Example/ })).toHaveTextContent(
      'Identity provider',
    )
    // Made, with an offered group ticked and a new one typed.
    await userEvent.click(page.getByRole('button', { name: 'New account' }))
    const made = within(await screen.findByRole('dialog', { name: 'New account' }))
    await userEvent.type(made.getByLabelText(/Username/), 'otto')
    await userEvent.type(made.getByLabelText(/^Name/), 'Otto Example')
    await userEvent.click(made.getByRole('checkbox', { name: 'editors' }))
    await userEvent.type(made.getByLabelText(/Other groups/), 'new-team')
    await userEvent.type(made.getByLabelText(/Temporary password/), 'a temporary password')
    await userEvent.click(made.getByRole('button', { name: 'Make the account' }))
    await expect(args.accounts?.onMake).toHaveBeenCalledWith({
      username: 'otto',
      name: 'Otto Example',
      groups: ['editors', 'new-team'],
      password: 'a temporary password',
    })
    await expect(screen.queryByRole('dialog')).toBeNull()
    // Edited: its name and groups as they are, changed.
    await userEvent.click(row.getByRole('button', { name: 'Edit Nina Example' }))
    const edited = within(await screen.findByRole('dialog', { name: 'Edit Nina Example' }))
    await expect(edited.getByRole('checkbox', { name: 'editors' })).toBeChecked()
    await expect(edited.queryByLabelText(/Username/)).toBeNull()
    await userEvent.click(edited.getByRole('checkbox', { name: 'staff' }))
    await userEvent.click(edited.getByRole('button', { name: 'Save' }))
    await expect(args.accounts?.onChange).toHaveBeenCalledWith(
      'm-nina',
      expect.objectContaining({ name: 'Nina Example', groups: ['editors', 'staff'] }),
    )
    // A temporary password for a forgotten one.
    await userEvent.click(row.getByRole('button', { name: 'Temporary password for Nina Example' }))
    const reset = within(
      await screen.findByRole('dialog', { name: 'Temporary password for Nina Example' }),
    )
    await userEvent.type(reset.getByLabelText(/Temporary password/), 'another temporary one')
    await userEvent.click(reset.getByRole('button', { name: 'Set the temporary password' }))
    await expect(args.accounts?.onTemporary).toHaveBeenCalledWith('m-nina', 'another temporary one')
    await userEvent.click(row.getByRole('button', { name: 'Disable Nina Example' }))
    await expect(args.accounts?.onDisabled).toHaveBeenCalledWith('m-nina', true)
  },
}

export const UsernameTaken: Story = {
  name: 'AC-A-21-1 a username taken, whatever its case, is refused, saying why',
  args: {
    accounts: {
      onMake: fn<AccountActions['onMake']>(async () =>
        Promise.reject(new ApiError(409, { status: 409, code: 'conflict', requestId: 'req-1' })),
      ),
      onChange: fn<AccountActions['onChange']>(async () => Promise.resolve()),
      onDisabled: fn<AccountActions['onDisabled']>(async () => Promise.resolve()),
      onTemporary: fn<AccountActions['onTemporary']>(async () => Promise.resolve()),
    },
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement)
    await userEvent.click(page.getByRole('button', { name: 'New account' }))
    const made = within(await screen.findByRole('dialog', { name: 'New account' }))
    await userEvent.type(made.getByLabelText(/Username/), 'Nina')
    await userEvent.type(made.getByLabelText(/^Name/), 'Another Nina')
    await userEvent.type(made.getByLabelText(/Temporary password/), 'a temporary password')
    await userEvent.click(made.getByRole('button', { name: 'Make the account' }))
    await expect(await made.findByRole('alert')).toHaveTextContent('This username is taken.')
  },
}

export const OwnAccount: Story = {
  name: 'AC-A-21-3 an administrator is offered no way to disable their own account',
  args: {
    ...Accounts.args,
    selfId: 'm-nina',
  },
  play: async ({ canvasElement }) => {
    const row = within(within(canvasElement).getByRole('row', { name: /Nina Example/ }))
    await expect(row.getByRole('button', { name: 'Edit Nina Example' })).toBeVisible()
    await expect(row.queryByRole('button', { name: 'Disable Nina Example' })).toBeNull()
  },
}
