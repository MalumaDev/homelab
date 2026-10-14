// The icon picker in the states of the agreed prototype; each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import type { Icon } from '@homelab/contract/icons'
import { IconPicker } from './icon-picker.tsx'

const meta = {
  component: IconPicker,
  args: { icon: null, emoji: false, onChoose: fn<(icon: Icon | null) => void>() },
} satisfies Meta<typeof IconPicker>
export default meta
type Story = StoryObj<typeof meta>

export const ProductIconsOnly: Story = {
  name: 'AC-B-20-2 with emoji off only the product’s icons are offered, and "rocket" finds the rocket',
  play: async ({ args, canvas }) => {
    await expect(canvas.queryByRole('tab')).toBeNull()
    await userEvent.type(await canvas.findByRole('searchbox', { name: 'Search icons' }), 'rocket')
    const icons = await canvas.findByRole('group', { name: 'Icons' })
    await userEvent.click(await within(icons).findByRole('button', { name: 'rocket' }))
    await expect(args.onChoose).toHaveBeenCalledWith({ kind: 'symbol', name: 'rocket', hue: null })
  },
}

export const NothingFound: Story = {
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByRole('searchbox', { name: 'Search icons' }), 'zzzz')
    await expect(await canvas.findByText('No icon matches “zzzz”.')).toBeVisible()
  },
}

export const Colouring: Story = {
  name: 'The chosen icon takes one of the eight colours, or none',
  args: { icon: { kind: 'symbol', name: 'rocket', hue: null } },
  play: async ({ args, canvas }) => {
    const colours = canvas.getByRole('group', { name: 'Icon colour' })
    await expect(within(colours).getByRole('button', { name: 'No colour' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await userEvent.click(within(colours).getByRole('button', { name: 'Blue' }))
    await expect(args.onChoose).toHaveBeenCalledWith({
      kind: 'symbol',
      name: 'rocket',
      hue: 'blue',
    })
  },
}

export const Removing: Story = {
  args: { icon: { kind: 'symbol', name: 'rocket', hue: 'blue' } },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Remove icon' }))
    await expect(args.onChoose).toHaveBeenCalledWith(null)
  },
}

export const WithEmoji: Story = {
  name: 'AC-B-20-2 with emoji on an emoji tab is offered, found by name, with Twemoji’s attribution',
  args: { emoji: true },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('tab', { name: 'Emoji' }))
    await userEvent.type(await canvas.findByRole('searchbox', { name: 'Search emoji' }), 'rocket')
    // Emojibase's lists arrive with a dynamic import, past the default second under the whole suite (task-88).
    const emoji = await canvas.findByRole('group', { name: 'Emoji' }, { timeout: 10_000 })
    await userEvent.click(
      await within(emoji).findByRole('button', { name: 'rocket' }, { timeout: 10_000 }),
    )
    await expect(args.onChoose).toHaveBeenCalledWith({ kind: 'emoji', emoji: '🚀' })
    await expect(canvas.getByRole('link', { name: 'Twemoji' })).toBeVisible()
  },
}

export const EmojiInItalian: Story = {
  name: 'Emoji are found by their name in the member’s language',
  args: { emoji: true },
  globals: { language: 'it' },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('tab', { name: 'Emoji' }))
    await userEvent.type(await canvas.findByRole('searchbox', { name: 'Cerca un’emoji' }), 'razzo')
    // The names arrive with a dynamic import of emojibase's lists, slow when the whole suite runs: ten seconds,
    // as the stories of Lucide's icons wait for theirs (task-88).
    const emoji = await canvas.findByRole('group', { name: 'Emoji' }, { timeout: 10_000 })
    await expect(
      await within(emoji).findByRole('button', { name: 'razzo' }, { timeout: 10_000 }),
    ).toBeVisible()
  },
}

export const ByKeyboard: Story = {
  name: 'Found and chosen by the keyboard alone',
  play: async ({ args, canvas }) => {
    await userEvent.click(await canvas.findByRole('searchbox', { name: 'Search icons' }))
    await userEvent.keyboard('rocket')
    const icons = await canvas.findByRole('group', { name: 'Icons' })
    await within(icons).findByRole('button', { name: 'rocket' })
    await userEvent.tab()
    await expect(within(icons).getAllByRole('button')[0]).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(args.onChoose).toHaveBeenCalledWith({ kind: 'symbol', name: 'rocket', hue: null })
  },
}
