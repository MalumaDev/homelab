import { readFileSync } from 'node:fs'
import {
  accentChecks,
  contrast,
  interfaceAccents,
  surfaces,
} from '@homelab/contract/appearance-rules'
import { describe, expect, test } from 'vitest'

// The eight hues of tags and icons (FR-B-10, FR-B-20): each one's text on its own tint meets WCAG 2.2 AA
// (4.5:1, NFR-020), in the light and in the dark interface, measured on the values tokens.css holds.
const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8')
const hues = ['gray', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple']

// The value of a token in a block of tokens.css: the first rule (light) or the dark one; an accent's is its
// fallback, the interface's own.
const valueIn = (block: string, name: string): string => {
  const found = new RegExp(`--${name}:\\s*(?:var\\(--[a-z-]+,\\s*)?(#[0-9a-f]{6})`).exec(block)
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

// The appearance's contrast check (FR-G-16) measures an accent on the surfaces this file holds, and the
// interface's own accents pass it.
describe('the surfaces an accent is checked on', () => {
  test.each([
    ['light', light],
    ['dark', dark],
  ] as const)('%s: the contract holds the tokens, and the accent passes', (theme, block) => {
    expect(surfaces[theme]).toEqual({
      page: valueIn(block, 'bg'),
      panels: valueIn(block, 'raised'),
      sidebar: valueIn(block, 'sunken'),
    })
    expect(valueIn(block, 'accent')).toBe(interfaceAccents[theme])
    for (const check of accentChecks(theme, valueIn(block, 'accent')))
      expect(check.ratio).toBeGreaterThanOrEqual(check.needs)
  })
})
