import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'

// The eight hues of tags and icons (FR-B-10, FR-B-20): each one's text on its own tint meets WCAG 2.2 AA
// (4.5:1, NFR-020), in the light and in the dark interface, measured on the values tokens.css holds.
const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8')
const hues = ['gray', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple']

const channel = (value: number): number => {
  const c = value / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
const luminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((at) => channel(Number.parseInt(hex.slice(at, at + 2), 16)))
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0)
}
const contrast = (a: string, b: string): number => {
  const [high, low] = [luminance(a), luminance(b)].toSorted((x, y) => y - x)
  return ((high ?? 0) + 0.05) / ((low ?? 0) + 0.05)
}

// The value of a token in a block of tokens.css: the first rule (light) or the dark one.
const valueIn = (block: string, name: string): string => {
  const found = new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`).exec(block)
  if (found?.[1] === undefined) throw new Error(`--${name} is missing`)
  return found[1]
}
const light = css.slice(0, css.indexOf('@media'))
const dark = css.slice(css.indexOf(":root[data-theme='dark']"))

describe('the hues of tags and icons', () => {
  test.each(hues)('%s text on its tint meets AA in light and dark', (hue) => {
    for (const block of [light, dark]) {
      const ratio = contrast(valueIn(block, `hue-${hue}-ink`), valueIn(block, `hue-${hue}-tint`))
      expect(ratio).toBeGreaterThanOrEqual(4.5)
    }
  })
})
