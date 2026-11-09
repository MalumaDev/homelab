import type { Language } from '@homelab/contract/identity'

// Values the palette needs that are not words of the interface (frontend.md: the translation lint checks every
// word of the views).

// The offer to switch language, in the language offered, as the prototype writes it.
export const languageOffer: Readonly<Record<Language, string>> = {
  it: 'Passa all’italiano',
  en: 'Switch to English',
}

// Text as the palette compares it with what was typed: lower case, without accents.
export const folded = (text: string): string =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

// The keys the palette's foot names.
export const keys = { enter: 'Enter', escape: 'Esc' }

// Where the list's active choice starts.
export const firstChoice = 'first'
