// A document's or a collection's icon, as the tree, lists and titles show it (FR-B-20); each story is also
// a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, waitFor } from 'storybook/test'
import { ItemIcon } from './item-icon.tsx'

const meta = {
  component: ItemIcon,
  args: { icon: null, folder: false, size: 24 },
} satisfies Meta<typeof ItemIcon>
export default meta
type Story = StoryObj<typeof meta>

export const DefaultPage: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')?.getAttribute('class') ?? '').toMatch(
      /file-text/,
    )
  },
}

export const DefaultFolder: Story = {
  args: { folder: true },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('svg')?.getAttribute('class') ?? '').toMatch(/folder/)
  },
}

export const BlueRocket: Story = {
  name: 'AC-B-20-1 a blue rocket, drawn in its hue',
  args: { icon: { kind: 'symbol', name: 'rocket', hue: 'blue' } },
  play: async ({ canvasElement }) => {
    await waitFor(
      async () =>
        expect(canvasElement.querySelector('svg')?.getAttribute('class') ?? '').toMatch(/rocket/),
      { timeout: 10_000 },
    )
    const tile = canvasElement.querySelector('span')
    await expect(tile?.getAttribute('style')).toContain('--hue-blue-tint')
  },
}

export const WithoutColour: Story = {
  args: { icon: { kind: 'symbol', name: 'book-open', hue: null } },
  play: async ({ canvasElement }) => {
    await waitFor(
      async () =>
        expect(canvasElement.querySelector('svg')?.getAttribute('class') ?? '').toMatch(
          /book-open/,
        ),
      {
        timeout: 10_000,
      },
    )
  },
}

export const UnknownName: Story = {
  name: 'An icon Lucide no longer has shows the default',
  args: { icon: { kind: 'symbol', name: 'no-such-icon', hue: null } },
  play: async ({ canvasElement }) => {
    await waitFor(async () =>
      expect(canvasElement.querySelector('svg')?.getAttribute('class') ?? '').toMatch(/file-text/),
    )
  },
}

export const EmojiIcon: Story = {
  name: 'An emoji icon is its Twemoji drawing, named by the emoji itself',
  args: { icon: { kind: 'emoji', emoji: '🚀' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: '🚀' })).toHaveAttribute('src', '/emoji/1f680.svg')
  },
}
