// A person's card as the prototype shows it (FR-E-15): name, e-mail, groups and role in this collection; none
// where the viewer may not see it; and a name or a face that opens it; each story is also a test, with axe
// (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent } from 'storybook/test'
import { PeopleProvider, PersonCardView, PersonName, type ShowPerson } from './person-card.tsx'

const grace = {
  id: 'm-grace',
  name: 'Grace Example',
  email: 'grace@example.test',
  groups: ['staff', 'editors'],
  role: 'writer',
} as const

const meta = {
  component: PersonCardView,
  args: { card: grace, onClose: fn<() => void>() },
} satisfies Meta<typeof PersonCardView>
export default meta
type Story = StoryObj<typeof meta>

export const Card: Story = {
  name: 'AC-E-15-1 a writer’s card: name, e-mail, groups and role in the collection',
  play: async ({ canvas, args }) => {
    await expect(canvas.getByRole('heading', { name: 'Grace Example' })).toBeVisible()
    await expect(canvas.getByText('grace@example.test')).toBeVisible()
    await expect(canvas.getByText('staff, editors')).toBeVisible()
    await expect(canvas.getByText('Role in this collection')).toBeVisible()
    await expect(canvas.getByText('Writer')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Close' }))
    await expect(args.onClose).toHaveBeenCalled()
  },
}

export const NoRole: Story = {
  name: 'AC-E-15-1 no role shown where the viewer may not see the collection, or the person has none',
  args: { card: { ...grace, role: null, email: null, groups: [] } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText('Role in this collection')).toBeNull()
    await expect(canvas.getAllByText('—')).toHaveLength(2)
  },
}

export const AgentCard: Story = {
  name: 'AC-E-15-1 an agent’s card names the member it acts for and that its token writes',
  args: { agent: 'Release bot' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Release bot' })).toBeVisible()
    await expect(canvas.getByText('Acts for')).toBeVisible()
    await expect(canvas.getByText('Grace Example')).toBeVisible()
    await expect(canvas.getByText('Reads and writes')).toBeVisible()
    await expect(canvas.queryByText('grace@example.test')).toBeNull()
  },
}

export const Loading: Story = {
  args: { card: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Loading…' })).toBeVisible()
  },
}

const show = fn<ShowPerson>()

export const OpenedFromANameAndAFace: Story = {
  name: 'AC-E-15-1 a comment’s author and a face of those present open the card, by keyboard too',
  render: () => (
    <PeopleProvider value={show}>
      <p>
        <PersonName memberId="m-grace" name="Grace Example" />{' '}
        <PersonName memberId="m-grace" name="Grace Example">
          <span aria-hidden>GE</span>
        </PersonName>{' '}
        <PersonName memberId="" name="Platform team" />
      </p>
    </PeopleProvider>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Grace Example' }))
    await expect(show).toHaveBeenLastCalledWith('m-grace', expect.anything())
    canvas.getByRole('button', { name: 'Details: Grace Example' }).focus()
    await userEvent.keyboard('{Enter}')
    await expect(show).toHaveBeenCalledTimes(2)
    await expect(canvas.queryByRole('button', { name: 'Platform team' })).toBeNull()
  },
}
