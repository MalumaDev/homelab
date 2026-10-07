// The member's light or dark interface on the page; the device's setting when they chose none (FR-F-12).
import type { Theme } from '@homelab/contract/identity'

export const applyTheme = (theme: Theme): void => {
  if (theme === 'device') delete document.documentElement.dataset['theme']
  else document.documentElement.dataset['theme'] = theme
}
