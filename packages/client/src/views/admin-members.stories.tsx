// The administration's Members and groups page (FR-G-11); each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { AdminMembers } from './admin-members.tsx'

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
