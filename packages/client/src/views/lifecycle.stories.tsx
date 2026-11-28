// Archived and trashed documents: the notice on the document, and the lists, in the states of the agreed
// prototype; each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { ArchivedCollectionNotice, StatusList, StatusNotice } from './lifecycle.tsx'

const meta = {
  component: StatusNotice,
  args: {
    status: 'archived',
    own: true,
    editable: true,
    onRestore: fn<() => void>(),
    onDelete: fn<() => void>(),
  },
} satisfies Meta<typeof StatusNotice>
export default meta
type Story = StoryObj<typeof meta>

export const Archived: Story = {
  play: async ({ args, canvas }) => {
    await expect(canvas.getByText(/This document is archived/)).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Unarchive' }))
    await expect(args.onRestore).toHaveBeenCalled()
  },
}

export const Trashed: Story = {
  name: 'Deleting for good asks first, in red',
  args: { status: 'trashed' },
  play: async ({ args, canvas }) => {
    await expect(canvas.getByText(/This document is in the trash/)).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Delete permanently' }))
    const alert = canvas.getByRole('alert')
    await expect(alert).toHaveTextContent(/cannot be undone/)
    await userEvent.click(within(alert).getByRole('button', { name: 'Delete permanently' }))
    await expect(args.onDelete).toHaveBeenCalled()
  },
}

export const TrashedForAReader: Story = {
  name: 'A reader is told, and offered nothing',
  args: { status: 'trashed', editable: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/This document is in the trash/)).toBeVisible()
    await expect(canvas.queryByRole('button')).toBeNull()
  },
}

export const UnderATrashedDocument: Story = {
  name: 'Under a trashed document, restoring is done from it',
  args: { status: 'trashed', own: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/is in the trash with a document above it/)).toBeVisible()
    await expect(canvas.queryByRole('button')).toBeNull()
  },
}

export const Active: Story = {
  args: { status: 'active' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.textContent).toBe('')
  },
}

export const InItalian: Story = {
  globals: { language: 'it' },
  args: { status: 'trashed' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Ripristina' })).toBeVisible()
  },
}

export const TrashList: StoryObj<typeof StatusList> = {
  render: (args) => <StatusList {...args} />,
  args: {
    status: 'trashed',
    documents: [
      { id: 'd1', title: 'Old runbook', collectionId: 'c1', changedAt: '2026-10-08T09:30:00.000Z' },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Trash' })).toBeVisible()
    await expect(canvas.getByRole('link', { name: 'Old runbook' })).toBeVisible()
  },
}

export const EmptyArchive: StoryObj<typeof StatusList> = {
  render: (args) => <StatusList {...args} />,
  args: { status: 'archived', documents: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Archive' })).toBeVisible()
    await expect(canvas.getByText('Nothing is archived.')).toBeVisible()
  },
}

export const ArchivedCollections: StoryObj<typeof StatusList> = {
  name: 'AC-B-17-2 an archived personal collection on the Archive page',
  render: (args) => <StatusList {...args} />,
  args: { status: 'archived', documents: [], collections: [{ id: 'c-notes', name: 'Notes' }] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Archived collections' })).toBeVisible()
    await expect(canvas.getByRole('link', { name: 'Notes' })).toHaveAttribute(
      'href',
      '/collections/c-notes',
    )
    await expect(canvas.queryByText('Nothing is archived.')).toBeNull()
  },
}

export const MovedCollection: StoryObj<typeof ArchivedCollectionNotice> = {
  name: 'AC-G-27-1 a local collection moved onto a server: read-only here, with a link to where it went',
  render: () => <ArchivedCollectionNotice movedTo="https://kb.example.test/collections/c-1" />,
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/here it is read-only/)).toBeVisible()
    await expect(canvas.getByRole('link', { name: 'where it went' })).toHaveAttribute(
      'href',
      'https://kb.example.test/collections/c-1',
    )
  },
}

export const ArchivedCollection: StoryObj<typeof ArchivedCollectionNotice> = {
  name: 'AC-B-17-2 an archived collection says it is read-only',
  render: () => <ArchivedCollectionNotice />,
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/no one changes it/)).toBeVisible()
  },
}
