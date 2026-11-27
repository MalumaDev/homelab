// The bell and its panel as the prototype shows them (FR-E-07, FR-E-09): none, unread, read and many; each story
// is also a test, with axe (decision-18).
import type { Notification } from '@homelab/contract/notifications'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, within } from 'storybook/test'
import { NotificationsMenu } from './notifications.tsx'

const now = new Date('2026-10-16T12:00:00.000Z')
const grace = { id: 'm-grace', name: 'Grace Example' }

const made = (
  id: string,
  kind: Notification['kind'],
  read: boolean,
  minutesAgo: number,
  text: string | null = null,
): Notification => ({
  id,
  kind,
  about: { kind: 'document', id: `d-${id}`, title: 'Release checklist' },
  actor: grace,
  text,
  createdAt: new Date(now.getTime() - minutesAgo * 60_000).toISOString(),
  read,
})

const three = [
  made('n1', 'mention', false, 5, 'Ask @Ada Example about the tag 🚀'),
  made('n2', 'comment', false, 180, 'Ten minutes is too short.'),
  made('n3', 'version', true, 1440),
]

const meta = {
  component: NotificationsMenu,
  args: {
    list: { notifications: three, unread: 2 },
    now,
    onRead: fn<(notificationId: string) => void>(),
    onReadAll: fn<() => void>(),
  },
} satisfies Meta<typeof NotificationsMenu>
export default meta
type Story = StoryObj<typeof meta>

export const NoNotifications: Story = {
  args: { list: { notifications: [], unread: 0 } },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Notifications' }))
    const panel = within(await screen.findByRole('dialog', { name: 'Notifications' }))
    await expect(
      panel.getByText(
        'No notifications. Mentions, comments and changes to documents you follow appear here.',
      ),
    ).toBeVisible()
    await expect(panel.queryByRole('button', { name: 'Mark all as read' })).toBeNull()
  },
}

export const Unread: Story = {
  name: 'AC-E-09-1 the unread count on the bell, each notification’s sentence, link and time',
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Notifications, 2 unread' }))
    const panel = within(await screen.findByRole('dialog', { name: 'Notifications' }))
    await expect(panel.getByText('5 minutes ago')).toBeVisible()
    await expect(panel.getByText('yesterday')).toBeVisible()
    const items = panel.getAllByRole('listitem')
    await expect(items[0]).toHaveTextContent(
      'Unread: Grace Example mentioned you in Release checklist',
    )
    await expect(items[1]).toHaveTextContent('Grace Example commented on Release checklist')
    await expect(items[2]).toHaveTextContent('Grace Example changed Release checklist')
    await expect(items[2]).not.toHaveTextContent('Unread')
    await expect(panel.getByRole('img', { name: '🚀' })).toBeVisible()
    const [first] = panel.getAllByRole('link', { name: 'Release checklist' })
    await expect(first).toHaveAttribute('href', '/documents/d-n1')
  },
}

export const MarkAllRead: Story = {
  name: 'AC-E-09-1 all marked as read at once',
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Notifications, 2 unread' }))
    const panel = within(await screen.findByRole('dialog', { name: 'Notifications' }))
    await userEvent.click(panel.getByRole('button', { name: 'Mark all as read' }))
    await expect(args.onReadAll).toHaveBeenCalled()
  },
}

export const AllRead: Story = {
  args: { list: { notifications: three.map((each) => ({ ...each, read: true })), unread: 0 } },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Notifications' }))
    const panel = within(await screen.findByRole('dialog', { name: 'Notifications' }))
    await expect(panel.queryByText(/Unread/)).toBeNull()
    await expect(panel.queryByRole('button', { name: 'Mark all as read' })).toBeNull()
  },
}

export const Many: Story = {
  name: 'AC-E-09-1 many notifications scroll inside the panel; someone gone is named so',
  args: {
    list: {
      notifications: Array.from({ length: 40 }, (_, index) => ({
        ...made(`m${index}`, 'comment', index > 20, index * 7, `Comment ${index}`),
        ...(index === 0 ? { actor: null } : {}),
      })),
      unread: 21,
    },
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Notifications, 21 unread' }))
    const panel = within(await screen.findByRole('dialog', { name: 'Notifications' }))
    await expect(panel.getAllByRole('listitem')).toHaveLength(40)
    await expect(panel.getAllByRole('listitem')[0]).toHaveTextContent('Someone commented on')
  },
}

export const AccessRequests: Story = {
  name: 'AC-A-14-1 AC-A-14-5 an administrator asked for access, with the note; a member told it was given',
  args: {
    list: {
      notifications: [
        made('a1', 'access-request', false, 2, 'For the release review.'),
        { ...made('a2', 'access-granted', false, 1), actor: null },
      ],
      unread: 2,
    },
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Notifications, 2 unread' }))
    const panel = within(await screen.findByRole('dialog', { name: 'Notifications' }))
    const items = panel.getAllByRole('listitem')
    await expect(items[0]).toHaveTextContent('Grace Example asks for access to Release checklist')
    await expect(items[0]).toHaveTextContent('For the release review.')
    await expect(items[1]).toHaveTextContent('You can now read Release checklist')
  },
}

export const Sharing: Story = {
  name: 'AC-B-21-1 AC-B-21-2 AC-B-21-3 AC-B-21-4 a request to make a collection shared, its answers, and one made at once',
  args: {
    list: {
      notifications: [
        {
          ...made('s1', 'sharing-request', false, 3),
          about: { kind: 'collection', id: 'c1', title: 'Ada’s notes' },
        },
        {
          ...made('s2', 'sharing-approved', false, 2),
          about: { kind: 'collection', id: 'c1', title: 'Ada’s notes' },
        },
        {
          ...made('s3', 'sharing-declined', false, 1, 'Move the shared pages to Team instead.'),
          about: { kind: 'collection', id: 'c1', title: 'Ada’s notes' },
        },
        {
          ...made('s4', 'sharing-done', true, 1),
          about: { kind: 'collection', id: 'c2', title: 'Recipes' },
        },
      ],
      unread: 3,
    },
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Notifications, 3 unread' }))
    const panel = within(await screen.findByRole('dialog', { name: 'Notifications' }))
    const items = panel.getAllByRole('listitem')
    await expect(items[0]).toHaveTextContent('Grace Example asks to make Ada’s notes shared')
    await expect(within(items[0] ?? document.body).getByRole('link')).toHaveAttribute(
      'href',
      '/admin/requests',
    )
    await expect(items[1]).toHaveTextContent('Grace Example approved making Ada’s notes shared')
    await expect(within(items[1] ?? document.body).getByRole('link')).toHaveAttribute(
      'href',
      '/collections/c1',
    )
    await expect(items[2]).toHaveTextContent('Grace Example declined making Ada’s notes shared')
    await expect(items[2]).toHaveTextContent('Move the shared pages to Team instead.')
    await expect(items[3]).toHaveTextContent('Grace Example made Recipes shared')
  },
}

export const Emergency: Story = {
  name: 'AC-A-20-2 AC-A-18-4 an owner told their collection was opened through emergency access, with the reason, and a link revoked there',
  args: {
    list: {
      notifications: [
        {
          ...made('e2', 'emergency-revoke', false, 1),
          about: { kind: 'collection', id: 'c1', title: 'Ada’s notes' },
        },
        {
          ...made('e1', 'emergency-access', false, 2, 'Owner on leave, the payroll is due'),
          about: { kind: 'collection', id: 'c1', title: 'Ada’s notes' },
        },
      ],
      unread: 2,
    },
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Notifications, 2 unread' }))
    const panel = within(await screen.findByRole('dialog', { name: 'Notifications' }))
    const items = panel.getAllByRole('listitem')
    await expect(items[0]).toHaveTextContent(
      'Grace Example revoked a link of Ada’s notes through emergency access',
    )
    await expect(items[1]).toHaveTextContent(
      'Grace Example opened Ada’s notes through emergency access',
    )
    await expect(items[1]).toHaveTextContent('Owner on leave, the payroll is due')
  },
}

export const GivenOrArchived: Story = {
  name: 'AC-B-17-1 AC-B-17-2 an owner told their collection was given away, archived and restored, with the reason',
  args: {
    list: {
      notifications: [
        {
          ...made('g3', 'collection-restored', false, 1, 'Needed again'),
          about: { kind: 'collection', id: 'c1', title: 'Ada’s notes' },
        },
        {
          ...made('g2', 'collection-archived', false, 2, 'Project over'),
          about: { kind: 'collection', id: 'c1', title: 'Ada’s notes' },
        },
        {
          ...made('g1', 'collection-given', false, 3, 'Ada left the team'),
          about: { kind: 'collection', id: 'c1', title: 'Ada’s notes' },
        },
      ],
      unread: 3,
    },
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Notifications, 3 unread' }))
    const panel = within(await screen.findByRole('dialog', { name: 'Notifications' }))
    const items = panel.getAllByRole('listitem')
    await expect(items[0]).toHaveTextContent('Grace Example restored Ada’s notes')
    await expect(items[1]).toHaveTextContent('Grace Example archived Ada’s notes')
    await expect(items[1]).toHaveTextContent('Project over')
    await expect(items[2]).toHaveTextContent('Grace Example gave Ada’s notes to a new owner')
    await expect(items[2]).toHaveTextContent('Ada left the team')
  },
}

export const LockEnded: Story = {
  name: 'AC-C-16-2 its editor told a collection administrator ended their lock',
  args: { list: { notifications: [made('l1', 'lock-ended', false, 1)], unread: 1 } },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Notifications, 1 unread' }))
    const panel = within(await screen.findByRole('dialog', { name: 'Notifications' }))
    await expect(panel.getByRole('listitem')).toHaveTextContent(
      'Grace Example ended your lock on Release checklist',
    )
  },
}

export const AccountPaused: Story = {
  name: 'AC-A-24-1 the administrators told a local account is paused, led to the members',
  args: {
    list: {
      notifications: [
        {
          ...made('p1', 'account-paused', false, 1),
          about: { kind: 'member', id: 'm-nina', title: 'Nina Example' },
          actor: null,
        },
      ],
      unread: 1,
    },
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Notifications, 1 unread' }))
    const panel = within(await screen.findByRole('dialog', { name: 'Notifications' }))
    await expect(panel.getByRole('listitem')).toHaveTextContent(
      'The account of Nina Example is paused after 10 wrong passwords',
    )
    await expect(panel.getByRole('link', { name: 'Nina Example' })).toHaveAttribute(
      'href',
      '/admin/members',
    )
  },
}
