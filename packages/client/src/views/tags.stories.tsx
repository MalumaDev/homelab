// A document's tags in the states of the agreed prototype; each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, within } from 'storybook/test'
import type { Hue } from '@homelab/contract/tags'
import { DocumentTags } from './tags.tsx'

const meta = {
  component: DocumentTags,
  args: {
    tags: [
      { name: 'incident', hue: 'red' },
      { name: 'runbook', hue: 'teal' },
    ],
    editable: true,
    suggestions: ['incident', 'onboarding', 'runbook'],
    onChange: fn<(tags: readonly string[]) => void>(),
    onColour: fn<(name: string, hue: Hue) => void>(),
  },
} satisfies Meta<typeof DocumentTags>
export default meta
type Story = StoryObj<typeof meta>

export const Editable: Story = {
  play: async ({ args, canvas }) => {
    const list = canvas.getByRole('list', { name: 'Tags' })
    await expect(within(list).getAllByRole('listitem')).toHaveLength(2)
    await userEvent.type(canvas.getByRole('combobox', { name: 'Add a tag' }), 'Onboarding{Enter}')
    await expect(args.onChange).toHaveBeenCalledWith(['incident', 'runbook', 'Onboarding'])
    await userEvent.click(canvas.getByRole('button', { name: 'Remove the tag runbook' }))
    await expect(args.onChange).toHaveBeenLastCalledWith(['incident'])
  },
}

export const Colouring: Story = {
  name: 'AC-B-10-2 an editor colours a tag green, and the choice shows',
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Colour of the tag incident' }))
    const group = await screen.findByRole('group', { name: 'Colour of the tag incident' })
    await expect(within(group).getByRole('button', { name: 'Red' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await userEvent.click(within(group).getByRole('button', { name: 'Green' }))
    await expect(args.onColour).toHaveBeenCalledWith('incident', 'green')
  },
}

export const ForAReader: Story = {
  args: { editable: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('incident')).toBeVisible()
    await expect(canvas.queryByRole('button')).toBeNull()
    await expect(canvas.queryByRole('combobox')).toBeNull()
  },
}

export const NoTagsForAReader: Story = {
  args: { editable: false, tags: [] },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.textContent).toBe('')
  },
}

export const InItalian: Story = {
  globals: { language: 'it' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('combobox', { name: 'Aggiungi un’etichetta' })).toBeVisible()
  },
}
