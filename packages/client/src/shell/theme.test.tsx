import { afterEach, describe, expect, test } from 'vitest'
import { applyDensity, applyTheme } from './theme.ts'

describe('the interface theme', () => {
  afterEach(() => {
    applyTheme('device')
  })

  test('AC-F-12-1 a chosen theme is set on the page, and the device’s setting is followed otherwise', () => {
    applyTheme('dark')
    expect(document.documentElement.dataset['theme']).toBe('dark')
    applyTheme('light')
    expect(document.documentElement.dataset['theme']).toBe('light')
    applyTheme('device')
    expect(document.documentElement.dataset['theme']).toBeUndefined()
  })
})

describe('the layout', () => {
  test('AC-F-10-1 a compact layout is set on the page, and the comfortable one is the default', () => {
    applyDensity('compact')
    expect(document.documentElement.dataset['density']).toBe('compact')
    applyDensity('comfortable')
    expect(document.documentElement.dataset['density']).toBeUndefined()
  })
})
