// Values the tag views need that are not words of the interface (frontend.md: the translation lint checks
// every word of the views).
import type { Hue } from '@homelab/contract/tags'
import type { CSSProperties } from 'react'

// The eight hues, in the agreed prototype's order (FR-B-10, FR-B-20).
export const hueOrder: readonly Hue[] = [
  'gray',
  'red',
  'orange',
  'yellow',
  'green',
  'teal',
  'blue',
  'purple',
]

// A tag drawn in its hue: its tint behind, its text over it (tokens.css, measured by tokens.test.ts).
export const hueStyle = (hue: Hue): CSSProperties => ({
  background: `var(--hue-${hue}-tint)`,
  color: `var(--hue-${hue}-ink)`,
})

// A swatch: the hue's tint, with a dot of its text colour.
export const swatchStyle = (hue: Hue): CSSProperties => ({ background: `var(--hue-${hue}-tint)` })
export const dotStyle = (hue: Hue): CSSProperties => ({ background: `var(--hue-${hue}-ink)` })
