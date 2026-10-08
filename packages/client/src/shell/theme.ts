// The member's light or dark interface on the page; the device's setting when they chose none (FR-F-12).
import type { Theme, Titles } from '@homelab/contract/identity'

export const applyTheme = (theme: Theme): void => {
  if (theme === 'device') delete document.documentElement.dataset['theme']
  else document.documentElement.dataset['theme'] = theme
}

// Long titles in the tree, cut or wrapped as the member chose (FR-F-11).
export const applyTitles = (titles: Titles): void => {
  if (titles === 'wrap') document.documentElement.dataset['titles'] = titles
  else delete document.documentElement.dataset['titles']
}
