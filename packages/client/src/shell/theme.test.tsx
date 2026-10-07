import { afterEach, describe, expect, test } from 'vitest'
import { applyTheme } from './theme.ts'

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
