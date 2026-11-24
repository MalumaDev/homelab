// The administration's Appearance page (FR-G-16, FR-G-19); each story is also a test, with axe (decision-18).
import type { Accents } from '@homelab/contract/appearance'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { ApiError } from '../api/api.ts'
import { AdminAppearance } from './admin-appearance.tsx'

const meta = {
  component: AdminAppearance,
  args: {
    appearance: { name: 'Example Co', accent: { light: null, dark: null }, logo: null },
    onAccents: fn<(accents: Accents) => void>(),
    onName: fn<(name: string) => void>(),
    onLogo: fn<(file: File) => void>(),
    onRemoveLogo: fn<() => void>(),
  },
} satisfies Meta<typeof AdminAppearance>
export default meta
type Story = StoryObj<typeof meta>

const typeAccent = async (canvas: HTMLElement, theme: string, value: string) => {
  const field = within(canvas).getByRole('textbox', {
    name: `Accent colour, ${theme} theme, as hexadecimal`,
  })
  await userEvent.clear(field)
  await userEvent.type(field, value)
}

export const Passing: Story = {
  name: 'AC-G-16-1 a colour that passes on every surface is previewed and saved for everyone',
  play: async ({ args, canvasElement }) => {
    const page = within(canvasElement)
    await typeAccent(canvasElement, 'light', '#1F4FC0')
    await expect(page.getByRole('figure', { name: 'Preview, light theme' })).toBeVisible()
    await expect(page.queryByRole('alert')).toBeNull()
    await userEvent.click(page.getByRole('button', { name: 'Save the colours' }))
    await expect(args.onAccents).toHaveBeenCalledWith({ light: '#1f4fc0', dark: null })
  },
}

export const Refused: Story = {
  name: 'AC-G-16-2 a colour below its contrast is measured as it is typed and refused with the ratio and the surface',
  play: async ({ args, canvasElement }) => {
    const page = within(canvasElement)
    await typeAccent(canvasElement, 'light', '#ffd400')
    const alert = page.getByRole('alert')
    await expect(alert).toHaveTextContent('on the page (light theme): 1.36:1, needs 4.5:1')
    await expect(alert).toHaveTextContent(
      'focus ring on the sidebar (light theme): 1.24:1, needs 3:1',
    )
    await expect(page.queryByRole('figure', { name: 'Preview, light theme' })).toBeNull()
    await expect(page.getByRole('button', { name: 'Save the colours' })).toBeDisabled()
    await userEvent.click(page.getByRole('button', { name: 'Back to the default colours' }))
    await expect(page.queryByRole('alert')).toBeNull()
    await userEvent.click(page.getByRole('button', { name: 'Save the colours' }))
    await expect(args.onAccents).toHaveBeenCalledWith({ light: null, dark: null })
  },
}

export const NotAColour: Story = {
  name: 'a value that is not yet a colour asks for its form',
  play: async ({ canvasElement }) => {
    await typeAccent(canvasElement, 'dark', '#12')
    await expect(within(canvasElement).getByRole('alert')).toHaveTextContent(
      'Dark theme: write the colour as # and six hexadecimal digits.',
    )
  },
}

export const Brand: Story = {
  name: 'AC-G-19-1 the name shown and the logo set, the logo removed',
  args: {
    appearance: {
      name: 'Example Co',
      accent: { light: null, dark: null },
      logo: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=',
    },
    saved: 'brand',
  },
  play: async ({ args, canvasElement }) => {
    const page = within(canvasElement)
    const name = page.getByRole('textbox', { name: 'Name shown' })
    await userEvent.clear(name)
    await userEvent.type(name, 'Example Org{Enter}')
    await expect(args.onName).toHaveBeenCalledWith('Example Org')
    await expect(page.getByRole('img', { name: 'The logo in use' })).toBeVisible()
    await userEvent.click(page.getByRole('button', { name: 'Remove the logo' }))
    await expect(args.onRemoveLogo).toHaveBeenCalled()
    await expect(page.getByRole('status')).toHaveTextContent('Name and logo saved for everyone.')
  },
}

export const LogoRefused: Story = {
  name: 'AC-G-19-2 a logo that is not a PNG, JPEG or WebP image is refused, saying why',
  args: {
    error: new ApiError(415, {
      status: 415,
      code: 'logo_type',
      violations: [{ path: 'logo', code: 'type' }],
      requestId: 'req-1',
    }),
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('alert')).toHaveTextContent(
      'A logo is a PNG, JPEG or WebP image.',
    )
  },
}
