// The administration's Collections page (FR-G-12); each story is also a test, with axe (decision-18).
import type { AdminCollection } from '@homelab/contract/admin-collections'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { AdminCollections } from './admin-collections.tsx'

const meta = {
  component: AdminCollections,
  args: {
    collections: [
      {
        id: 'c-engineering',
        name: 'Engineering',
        storage: 'git',
        admins: [
          { kind: 'group', name: 'editors' },
          { kind: 'member', id: 'm-grace', name: 'Grace Example' },
        ],
        documents: 42,
      },
      {
        id: 'c-handbook',
        name: 'Handbook',
        storage: 'database',
        admins: [],
        documents: 7,
      },
    ],
    onRoles: fn<(collection: AdminCollection) => void>(),
  },
} satisfies Meta<typeof AdminCollections>
export default meta
type Story = StoryObj<typeof meta>

export const Listed: Story = {
  name: 'AC-G-12-1 the shared collections with storage, collection administrators and documents, personal ones not listed',
  play: async ({ canvasElement }) => {
    const page = within(canvasElement)
    await expect(page.getByText(/Personal collections are not listed/)).toBeVisible()
    const rows = page.getAllByRole('row')
    await expect(rows).toHaveLength(3)
    await expect(rows[1]).toHaveTextContent('Git repository')
    await expect(rows[1]).toHaveTextContent('editors, Grace Example')
    await expect(rows[1]).toHaveTextContent('42')
    await expect(rows[2]).toHaveTextContent('Database')
    await expect(rows[2]).toHaveTextContent('none, falls to administrators')
    await expect(page.getByRole('link', { name: 'Handbook' })).toHaveAttribute(
      'href',
      '/collections/c-handbook',
    )
  },
}

export const Roles: Story = {
  name: 'AC-G-12-1 a collection’s members and roles opened by keyboard',
  play: async ({ args, canvasElement }) => {
    const page = within(canvasElement)
    page.getByRole('button', { name: 'Members and roles of Handbook' }).focus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onRoles).toHaveBeenCalledWith(expect.objectContaining({ id: 'c-handbook' }))
  },
}

export const Empty: Story = {
  name: 'no shared collection yet',
  args: { collections: [] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('No shared collection yet.')).toBeVisible()
  },
}
