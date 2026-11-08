// The command palette's key and its theme action (FR-F-08, FR-F-12).
import type { Language, Theme } from '@homelab/contract/identity'
import { useEffect } from 'react'

// Ctrl+K, or Cmd+K on a Mac, and no other modifier.
export const opensPalette = (
  event: Readonly<Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>>,
): boolean =>
  event.key.toLowerCase() === 'k' &&
  (event.ctrlKey || event.metaKey) &&
  !event.altKey &&
  !event.shiftKey

// Light if dark is shown, dark otherwise; what is shown is the device's when the member chose neither.
export const otherTheme = (theme: Theme, deviceDark: boolean): Theme =>
  theme === 'dark' || (theme === 'device' && deviceDark) ? 'light' : 'dark'

export const deviceDark = (): boolean => window.matchMedia('(prefers-color-scheme: dark)').matches

export const searchAddress = '/search'

export const otherLanguage = (language: Language): Language => (language === 'en' ? 'it' : 'en')

// The palette's key as the top bar's button names it.
export const shortcut = { aria: 'Control+K Meta+K', shown: 'Ctrl K' }

// The palette's key, anywhere on the page.
export const usePaletteKey = (onKey: () => void): void => {
  useEffect(() => {
    const stop = new AbortController()
    window.addEventListener(
      'keydown',
      (event) => {
        if (!opensPalette(event)) return
        event.preventDefault()
        onKey()
      },
      { signal: stop.signal },
    )
    return () => {
      stop.abort()
    }
  }, [onKey])
}
