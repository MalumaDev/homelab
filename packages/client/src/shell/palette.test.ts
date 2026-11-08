import { describe, expect, test } from 'vitest'
import { opensPalette, otherTheme } from './palette.ts'

const key = (
  init: Partial<Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>>,
) => ({
  key: 'k',
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  ...init,
})

// The command palette's key and its theme action (FR-F-08, FR-F-12).
describe('the command palette', () => {
  test('AC-F-08-1 Ctrl+K, or Cmd+K on a Mac, opens the palette; K alone or with other keys does not', () => {
    expect(opensPalette(key({ ctrlKey: true }))).toBe(true)
    expect(opensPalette(key({ metaKey: true }))).toBe(true)
    expect(opensPalette(key({ key: 'K', ctrlKey: true }))).toBe(true)
    expect(opensPalette(key({}))).toBe(false)
    expect(opensPalette(key({ ctrlKey: true, shiftKey: true }))).toBe(false)
    expect(opensPalette(key({ ctrlKey: true, altKey: true }))).toBe(false)
    expect(opensPalette(key({ key: 'j', ctrlKey: true }))).toBe(false)
  })

  test('switching between light and dark starts from what is shown, the device’s when none was chosen', () => {
    expect(otherTheme('dark', false)).toBe('light')
    expect(otherTheme('light', true)).toBe('dark')
    expect(otherTheme('device', true)).toBe('light')
    expect(otherTheme('device', false)).toBe('dark')
  })
})
