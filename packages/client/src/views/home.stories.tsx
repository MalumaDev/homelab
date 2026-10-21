// The home as the prototype shows it (FR-E-12 to FR-E-14): the greeting after the device's time, the day, then
// pinned, recently viewed and created documents; a member with nothing yet welcomed; each story is also a test,
// with axe (decision-18). 2026-10-20 is a Tuesday.
import type { HomeDocument } from '@homelab/contract/home'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { HomePage } from './home.tsx'

const made = (id: string, title: string, collection: string): HomeDocument => ({
  id,
  title,
  icon: null,
  collection: { id: `c-${collection}`, name: collection },
})

const meta = {
  component: HomePage,
  args: {
    name: 'Ada',
    now: new Date(2026, 9, 20, 8, 10),
    first: false,
    home: {
      pinned: [made('d1', 'Release checklist', 'Team')],
      recent: [made('d2', 'Incident review 🚑', 'Team'), made('d3', 'Reading list', 'Ada’s notes')],
      created: [made('d3', 'Reading list', 'Ada’s notes')],
    },
  },
} satisfies Meta<typeof HomePage>
export default meta
type Story = StoryObj<typeof meta>

export const Morning: Story = {
  name: 'AC-E-14-1 Ada at 08:10 on a Tuesday is greeted for the morning; her pinned, recent and created documents',
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent(
      /^(Good morning|Morning), Ada/,
    )
    await expect(canvas.getByText('Tuesday, October 20')).toBeVisible()
    const pinned = within(canvas.getByRole('region', { name: 'Pinned' }))
    await expect(pinned.getByRole('link', { name: 'Release checklist' })).toHaveAttribute(
      'href',
      '/documents/d1',
    )
    const recent = within(canvas.getByRole('region', { name: 'Recently viewed' }))
    await expect(recent.getAllByRole('link')).toHaveLength(2)
    await expect(recent.getByText('Ada’s notes')).toBeVisible()
    await expect(
      within(canvas.getByRole('region', { name: 'Created by you' })).getAllByRole('link'),
    ).toHaveLength(1)
  },
}

export const Evening: Story = {
  name: 'AC-E-14-1 at 19:45, for the evening',
  args: { now: new Date(2026, 9, 20, 19, 45) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent(
      /^(Good evening|Evening), Ada/,
    )
  },
}

export const MondayMorning: Story = {
  args: { now: new Date(2026, 9, 19, 9, 0) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('A new week, Ada')
  },
}

export const Italian: Story = {
  name: 'AC-E-14-1 in Italian, in Italian',
  globals: { language: 'it' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent(/^Buongiorno, Ada/)
    await expect(canvas.getByText('Martedì 20 ottobre')).toBeVisible()
    await expect(canvas.getByRole('region', { name: 'Fissati' })).toBeVisible()
  },
}

const create = fn<() => void>()

export const FirstTime: Story = {
  name: 'A member with nothing yet: welcomed, offered a new collection, and the empty lists say what fills them',
  args: {
    first: true,
    home: { pinned: [], recent: [], created: [] },
    newCollection: (
      <button type="button" onClick={create}>
        New collection
      </button>
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Welcome to homelab' })).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'New collection' }))
    await expect(create).toHaveBeenCalled()
    await expect(
      canvas.getByText('Pin a document to keep it here: choose Pin in its menu.'),
    ).toBeVisible()
    await expect(canvas.getByText('Documents you open appear here.')).toBeVisible()
    await expect(canvas.getByText('Documents you create appear here.')).toBeVisible()
  },
}

const pinned = fn<(documentId: string, pinned: boolean) => void>()

export const Pins: Story = {
  name: 'AC-E-12-1 each document pinned or not beside it; a pinned one unpinned, another pinned',
  args: { onPin: pinned },
  play: async ({ canvas }) => {
    const pinnedList = within(canvas.getByRole('region', { name: 'Pinned' }))
    const toggle = pinnedList.getByRole('button', { name: 'Pin Release checklist' })
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(toggle)
    await expect(pinned).toHaveBeenLastCalledWith('d1', false)
    const recent = within(canvas.getByRole('region', { name: 'Recently viewed' }))
    const reading = recent.getByRole('button', { name: 'Pin Reading list' })
    await expect(reading).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(reading)
    await expect(pinned).toHaveBeenLastCalledWith('d3', true)
  },
}
