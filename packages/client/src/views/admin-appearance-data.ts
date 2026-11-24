// What the Appearance page measures as it is typed (FR-G-16): a theme's accent, the interface's own when none is
// set, and its checks; and the logo's bounds (FR-G-19).
import {
  accentChecks,
  colourPattern,
  interfaceAccents,
  type AccentCheck,
  type Theme,
} from '@homelab/contract/appearance-rules'
import type { Accents } from '@homelab/contract/appearance'

export { logoLimit, logoTypes } from '@homelab/contract/appearance-rules'

export const themes = ['light', 'dark'] as const satisfies readonly Theme[]

export const shownAccent = (theme: Theme, accent: string | null): string =>
  accent ?? interfaceAccents[theme]

export const isColour = (value: string): boolean => colourPattern.test(value)

// The checks of a colour as typed; none while it is not yet a colour.
export const checksOf = (theme: Theme, value: string): readonly AccentCheck[] =>
  isColour(value) ? accentChecks(theme, value) : []

export const failing = (check: AccentCheck): boolean => check.ratio < check.needs

// Rounded down, as the server does, so a ratio just short of its bound never reads as reaching it.
export const ratioText = (ratio: number): string => (Math.floor(ratio * 100) / 100).toFixed(2)

// Back to the interface's own: an accent equal to it is sent as none.
export const accentToSave = (theme: Theme, value: string): string | null =>
  value.toLowerCase() === interfaceAccents[theme] ? null : value.toLowerCase()

export type Drafts = Readonly<Record<Theme, string>>

// Each theme's accent as shown in its field: the interface's own while none is set.
export const draftsOf = (accents: Accents): Drafts => ({
  light: shownAccent('light', accents.light),
  dark: shownAccent('dark', accents.dark),
})

export const defaultDrafts: Drafts = draftsOf({ light: null, dark: null })

export const accentsToSave = (drafts: Drafts): Accents => ({
  light: accentToSave('light', drafts.light),
  dark: accentToSave('dark', drafts.dark),
})

// What was saved last, said once it is.
export type Saved = 'accents' | 'brand'
export const savedAccents: Saved = 'accents'
export const savedBrand: Saved = 'brand'
