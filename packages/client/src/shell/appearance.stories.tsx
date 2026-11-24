// The administrator's accent applied to the page (FR-G-16): links and primary actions take it from the tokens, in
// each theme; each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, within } from 'storybook/test'
import { primary } from '../ui/styles.ts'
import { applyAccents } from './appearance.ts'

const Sample = () => (
  <div className="grid justify-items-start gap-3">
    <a href="#example" className="text-accent underline">
      A link
    </a>
    <button type="button" className={primary}>
      New document
    </button>
  </div>
)

const meta = { component: Sample } satisfies Meta<typeof Sample>
export default meta
type Story = StoryObj<typeof meta>

export const Applied: Story = {
  name: 'AC-G-16-1 an accent that passes is what links and primary actions use, in its theme',
  play: async ({ canvasElement }) => {
    const root = document.documentElement
    const theme = root.dataset['theme']
    root.dataset['theme'] = 'light'
    try {
      applyAccents({ light: '#1f4fc0', dark: '#8fb0ff' })
      const page = within(canvasElement)
      await expect(getComputedStyle(page.getByRole('link')).color).toBe('rgb(31, 79, 192)')
      await expect(getComputedStyle(page.getByRole('button')).backgroundColor).toBe(
        'rgb(31, 79, 192)',
      )
      root.dataset['theme'] = 'dark'
      await expect(getComputedStyle(page.getByRole('link')).color).toBe('rgb(143, 176, 255)')
      await expect(getComputedStyle(page.getByRole('button')).color).toBe('rgb(16, 22, 42)')
    } finally {
      applyAccents({ light: null, dark: null })
      if (theme === undefined) delete root.dataset['theme']
      else root.dataset['theme'] = theme
    }
  },
}
