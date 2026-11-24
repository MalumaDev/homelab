// The system's appearance (FR-G-16, FR-G-19): an accent colour for each theme and the name and logo it shows, read
// without a session so public pages show them too. The contrast check is this one function, the server's refusal and
// the client's measure as it is typed alike (WCAG 2.2, NFR-020).
import { z } from 'zod'

export const defaultName = 'homelab'
export const nameLimit = 40
export const logoLimit = 1024 * 1024
export const logoTypes = ['image/png', 'image/jpeg', 'image/webp'] as const

export const hexColour = z.string().regex(/^#[0-9a-f]{6}$/i)

// The surfaces an accent is used on, as the client's tokens.css holds them (its tokens.test.ts checks they agree).
export const surfaces = {
  light: { page: '#faf9f7', panels: '#ffffff', sidebar: '#f1efeb' },
  dark: { page: '#171613', panels: '#201e1a', sidebar: '#131210' },
} as const
export type Theme = keyof typeof surfaces

// Text on the accent is white or near-black, whichever contrasts more.
const inks = ['#ffffff', '#10162a'] as const

const channel = (value: number): number => {
  const c = value / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
const luminance = (hex: string): number => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) =>
    channel(Number.parseInt(hex.slice(at, at + 2), 16)),
  )
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

// The WCAG 2.2 contrast ratio of two `#rrggbb` colours, 1 to 21.
export const contrast = (a: string, b: string): number => {
  const [x, y] = [luminance(a), luminance(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

export const onAccent = (accent: string): string =>
  contrast(accent, inks[0]) >= contrast(accent, inks[1]) ? inks[0] : inks[1]

export interface AccentCheck {
  // Where it is measured: text and links on the page and on panels, the focus ring on the sidebar, text on the
  // colour itself (primary actions, selection).
  readonly surface: 'page' | 'panels' | 'sidebar' | 'onAccent'
  readonly ratio: number
  readonly needs: number
}

export const accentChecks = (theme: Theme, accent: string): readonly AccentCheck[] => {
  const on = surfaces[theme]
  return [
    { surface: 'page', ratio: contrast(accent, on.page), needs: 4.5 },
    { surface: 'panels', ratio: contrast(accent, on.panels), needs: 4.5 },
    { surface: 'sidebar', ratio: contrast(accent, on.sidebar), needs: 3 },
    { surface: 'onAccent', ratio: contrast(accent, onAccent(accent)), needs: 4.5 },
  ]
}

// Each theme's accent; none is the interface's own.
export const accents = z.object({ light: hexColour.nullable(), dark: hexColour.nullable() })

export const appearanceName = z.object({ name: z.string().trim().min(1).max(nameLimit) })

export const appearance = z.object({
  name: z.string(),
  accent: accents,
  // The logo's address, changing with each new logo; none shows the system's own.
  logo: z.string().nullable(),
})

export type Accents = z.infer<typeof accents>
export type Appearance = z.infer<typeof appearance>
