// The administration's Personal collections page, emergency access, and a collection given away or archived
// (FR-A-20, FR-A-18, FR-B-17); each story is also a
// test, with axe (decision-18).
import type { PersonalCollection } from '@homelab/contract/admin-emergency'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, within } from 'storybook/test'
import { AdminPersonal, EmergencyLine, EmergencyLinks } from './admin-personal.tsx'

const now = new Date('2026-11-24T09:18:00.000Z')
const notes: PersonalCollection = {
  id: 'c-notes',
  name: 'Ada’s notes',
  owner: { id: 'm-ada', name: 'Ada Example' },
  members: 3,
  emergency: null,
  archived: false,
}
const drafts: PersonalCollection = {
  id: 'c-drafts',
  name: 'Drafts',
  owner: { id: 'm-grace', name: 'Grace Example' },
  members: 1,
  emergency: null,
  archived: false,
}
const open: PersonalCollection = {
  ...notes,
  emergency: { startedAt: '2026-11-24T09:00:00.000Z', endsAt: '2026-11-24T10:00:00.000Z' },
}
const links = [
  {
    id: 's1',
    documentId: 'd1',
    documentTitle: 'Payroll',
    collectionId: 'c-notes',
    createdBy: 'm-ada',
    createdAt: '2026-11-20T08:00:00.000Z',
    views: 12,
  },
]

const meta = {
  component: AdminPersonal,
  args: {
    collections: [notes, drafts],
    minutes: 60,
    now,
    onStart: fn<(collection: PersonalCollection, reason: string) => void>(),
    onEnd: fn<(collection: PersonalCollection) => void>(),
    links: {},
    members: [
      { id: 'm-ada', name: 'Ada Example' },
      { id: 'm-grace', name: 'Grace Example' },
      { id: 'm-linus', name: 'Linus Example' },
    ],
    onGive: fn<(collection: PersonalCollection, to: string, reason: string) => void>(),
    onArchive: fn<(collection: PersonalCollection, archived: boolean, reason: string) => void>(),
  },
} satisfies Meta<typeof AdminPersonal>
export default meta
type Story = StoryObj<typeof meta>

export const Listed: Story = {
  name: 'AC-A-20-1 the personal collections with owner, name and members with access, nothing more',
  play: async ({ canvasElement }) => {
    const rows = within(canvasElement).getAllByRole('row')
    await expect(rows).toHaveLength(3)
    await expect(rows[1]).toHaveTextContent('Ada’s notes')
    await expect(rows[1]).toHaveTextContent('Ada Example')
    await expect(rows[1]).toHaveTextContent('3')
    await expect(within(canvasElement).queryByRole('link')).toBeNull()
  },
}

export const Asked: Story = {
  name: 'AC-A-20-1 emergency access asks a reason, says the time, and starts only with one',
  play: async ({ args, canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole('button', { name: 'Emergency access to Ada’s notes' }),
    )
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Emergency access to Ada’s notes' }),
    )
    await expect(dialog.getByText(/change nothing, for 60 minutes/)).toBeVisible()
    const start = dialog.getByRole('button', { name: 'Start emergency access' })
    await expect(start).toBeDisabled()
    await userEvent.type(
      dialog.getByRole('textbox', { name: 'Reason, told to Ada Example' }),
      'Owner on leave, the payroll is due',
    )
    await userEvent.click(start)
    await expect(args.onStart).toHaveBeenCalledWith(notes, 'Owner on leave, the payroll is due')
  },
}

export const InEmergency: Story = {
  name: 'AC-A-20-1 AC-A-18-4 in emergency access: the time left, the way in, End now and the links, each revocable',
  args: {
    collections: [open, drafts],
    links: {
      'c-notes': <EmergencyLinks links={links} onRevoke={fn<(shareId: string) => void>()} />,
    },
  },
  play: async ({ args, canvasElement }) => {
    const section = within(
      within(canvasElement).getByRole('region', { name: 'Emergency access to Ada’s notes' }),
    )
    await expect(section.getByText(/read-only, 42 minutes left/)).toBeVisible()
    await expect(section.getByRole('link', { name: 'Open' })).toHaveAttribute(
      'href',
      '/collections/c-notes',
    )
    await expect(section.getByText(/Created .* 12 views/)).toBeVisible()
    await expect(section.getByRole('button', { name: 'Revoke the link to Payroll' })).toBeVisible()
    await userEvent.click(section.getByRole('button', { name: 'End now' }))
    await expect(args.onEnd).toHaveBeenCalledWith(open)
  },
}

export const Give: Story = {
  name: 'AC-B-17-1 given to another member, never its owner, only with a reason',
  play: async ({ args, canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole('button', { name: 'More for Ada’s notes' }),
    )
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Give to another member…' }))
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Give Ada’s notes to another member' }),
    )
    await expect(dialog.getByText(/You read nothing in it/)).toBeVisible()
    const give = dialog.getByRole('button', { name: 'Give it' })
    await expect(give).toBeDisabled()
    await userEvent.click(dialog.getByRole('button', { name: /New owner/ }))
    await expect(screen.queryByRole('option', { name: 'Ada Example' })).toBeNull()
    await userEvent.click(await screen.findByRole('option', { name: 'Grace Example' }))
    await expect(give).toBeDisabled()
    await userEvent.type(
      dialog.getByRole('textbox', { name: 'Reason, told to Ada Example' }),
      'Ada left the team',
    )
    await userEvent.click(give)
    await expect(args.onGive).toHaveBeenCalledWith(notes, 'm-grace', 'Ada left the team')
  },
}

export const Archived: Story = {
  name: 'AC-B-17-2 archived with a reason, marked so, and restored with one',
  args: { collections: [{ ...notes, archived: true }, drafts] },
  play: async ({ args, canvasElement }) => {
    const rows = within(canvasElement).getAllByRole('row')
    await expect(rows[1]).toHaveTextContent('Archived')
    await userEvent.click(
      within(canvasElement).getByRole('button', { name: 'More for Ada’s notes' }),
    )
    await expect(screen.queryByRole('menuitem', { name: 'Archive…' })).toBeNull()
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Restore…' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Restore Ada’s notes' }))
    await userEvent.type(
      dialog.getByRole('textbox', { name: 'Reason, told to Ada Example' }),
      'Needed again',
    )
    await userEvent.click(dialog.getByRole('button', { name: 'Restore' }))
    await expect(args.onArchive).toHaveBeenCalledWith(
      { ...notes, archived: true },
      false,
      'Needed again',
    )
  },
}

export const Archive: Story = {
  name: 'AC-B-17-2 archiving says what it does and asks a reason',
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'More for Drafts' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Archive…' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Archive Drafts' }))
    await expect(dialog.getByText(/its links stop working/)).toBeVisible()
    await userEvent.type(
      dialog.getByRole('textbox', { name: 'Reason, told to Grace Example' }),
      'Project over',
    )
    await userEvent.click(dialog.getByRole('button', { name: 'Archive it' }))
    await expect(args.onArchive).toHaveBeenCalledWith(drafts, true, 'Project over')
  },
}

export const Revoke: StoryObj<typeof EmergencyLinks> = {
  name: 'AC-A-18-4 a link revoked from the emergency section',
  render: (args) => <EmergencyLinks {...args} />,
  args: { links, onRevoke: fn<(shareId: string) => void>() },
  play: async ({ args, canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole('button', { name: 'Revoke the link to Payroll' }),
    )
    await expect(args.onRevoke).toHaveBeenCalledWith('s1')
  },
}

export const LastMinute: StoryObj<typeof EmergencyLine> = {
  name: 'the banner’s line in the last minute',
  render: (args) => <EmergencyLine {...args} />,
  args: {
    collection: {
      ...open,
      emergency: { startedAt: open.emergency?.startedAt ?? '', endsAt: '2026-11-24T09:18:30.000Z' },
    },
    now,
    onEnd: fn<(collection: PersonalCollection) => void>(),
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(/read-only, 1 minute left/)).toBeVisible()
  },
}
