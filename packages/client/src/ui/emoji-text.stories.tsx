// Emoji in what members write, drawn with Twemoji on every device (FR-C-15, decision-20), the way Twemoji's
// own library and Mastodon do it; each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, waitFor } from 'storybook/test'
import { EmojiImage, EmojiText } from './emoji-text.tsx'

const meta = {
  component: EmojiText,
  args: { text: 'Launch 🚀' },
} satisfies Meta<typeof EmojiText>
export default meta
type Story = StoryObj<typeof meta>

export const Rocket: Story = {
  name: 'AC-C-15-1 the rocket is a Twemoji image whose text is the character 🚀',
  play: async ({ canvas }) => {
    const image = canvas.getByRole('img', { name: '🚀' })
    await expect(image).toHaveAttribute('src', '/emoji/1f680.svg')
    await expect(image).toHaveAttribute('alt', '🚀')
    await expect(image).toHaveAttribute('draggable', 'false')
    // Served from our own origin, and drawn.
    await waitFor(async () => expect(image.getBoundingClientRect().width).toBeGreaterThan(0))
    const served = await fetch('/emoji/1f680.svg')
    await expect(served.status).toBe(200)
  },
}

export const Sequences: Story = {
  name: 'Skin tones, flags and joined emoji are one image each; the variation selector is dropped',
  args: { text: '👋🏽 🇮🇹 👩‍💻 ❤️' },
  play: async ({ canvas }) => {
    const sources = canvas.getAllByRole('img').map((image) => image.getAttribute('src'))
    await expect(sources).toEqual([
      '/emoji/1f44b-1f3fd.svg',
      '/emoji/1f1ee-1f1f9.svg',
      '/emoji/1f469-200d-1f4bb.svg',
      '/emoji/2764.svg',
    ])
  },
}

export const NoEmoji: Story = {
  args: { text: 'Plain title' },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.queryByRole('img')).toBeNull()
    await expect(canvasElement.textContent).toBe('Plain title')
  },
}

export const MissingDrawing: StoryObj<typeof EmojiImage> = {
  name: 'An emoji whose drawing does not load shows as the character itself',
  render: (args) => <EmojiImage {...args} />,
  args: { emoji: '🚀', src: '/emoji/not-there.svg' },
  play: async ({ canvas, canvasElement }) => {
    await waitFor(async () => expect(canvas.queryByRole('img')).toBeNull())
    await expect(canvasElement.textContent).toBe('🚀')
  },
}
