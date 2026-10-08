// Emoji in what members write, drawn with Twemoji on every device (FR-C-15, decision-20); each story is
// also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { EmojiText } from './emoji-text.tsx'

const meta = {
  component: EmojiText,
  args: { text: 'Launch 🚀' },
} satisfies Meta<typeof EmojiText>
export default meta
type Story = StoryObj<typeof meta>

export const Rocket: Story = {
  name: 'AC-C-15-1 the rocket is drawn by Twemoji, and stays the character 🚀',
  play: async ({ canvasElement }) => {
    await expect(canvasElement.textContent).toBe('Launch 🚀')
    const drawn = [...canvasElement.querySelectorAll('[data-emoji]')].map(
      (each) => getComputedStyle(each).backgroundImage,
    )
    await expect(drawn).toHaveLength(1)
    await expect(drawn[0]).toContain('/emoji/1f680.svg')
    // Served from our own origin.
    const served = await fetch('/emoji/1f680.svg')
    await expect(served.status).toBe(200)
    await expect(served.headers.get('content-type')).toContain('svg')
  },
}

export const Sequences: Story = {
  name: 'Skin tones, flags and joined emoji are one drawing each; the variation selector is dropped',
  args: { text: '👋🏽 🇮🇹 👩‍💻 ❤️' },
  play: async ({ canvasElement }) => {
    const drawn = [...canvasElement.querySelectorAll('[data-emoji]')].map(
      (each) => getComputedStyle(each).backgroundImage,
    )
    await expect(drawn).toHaveLength(4)
    await expect(drawn[0]).toContain('/emoji/1f44b-1f3fd.svg')
    await expect(drawn[1]).toContain('/emoji/1f1ee-1f1f9.svg')
    await expect(drawn[2]).toContain('/emoji/1f469-200d-1f4bb.svg')
    await expect(drawn[3]).toContain('/emoji/2764.svg')
  },
}

export const NoEmoji: Story = {
  args: { text: 'Plain title' },
  play: async ({ canvasElement }) => {
    await expect(
      [...canvasElement.querySelectorAll('[data-emoji]')].map(
        (each) => getComputedStyle(each).backgroundImage,
      ),
    ).toHaveLength(0)
    await expect(canvasElement.textContent).toBe('Plain title')
  },
}
