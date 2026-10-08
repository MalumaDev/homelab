// Finding an icon or an emoji by what the member types (FR-B-20, decision-20 point 3): values, not words of
// the interface.

import type { Language } from '@homelab/contract/identity'
import type { Icon } from '@homelab/contract/icons'
import type { Hue } from '@homelab/contract/tags'

export const symbolIcon = (name: string, hue: Hue | null): Icon => ({ kind: 'symbol', name, hue })
export const emojiIcon = (emoji: string): Icon => ({ kind: 'emoji', emoji })

// The language of the emoji names: the interface's.
export const emojiLanguage = (locale: string): Language => (locale === 'it' ? 'it' : 'en')

// Without accents or case, so "perche" finds "perché".
export const fold = (text: string): string =>
  text.normalize('NFD').replaceAll(/\p{M}/gu, '').toLowerCase().trim()

// Lucide's names, "arrow-up" found by "arrow up" as well.
export const findIcons = (names: readonly string[], typed: string): readonly string[] => {
  const wanted = fold(typed).replaceAll(/\s+/g, '-')
  return wanted === '' ? names : names.filter((name) => name.includes(wanted))
}

export interface EmojiEntry {
  readonly emoji: string
  // Its name in the member's language, then in English when the member's has none.
  readonly label: string
  // Every word it is found by, folded.
  readonly words: string
}

interface Emojibase {
  readonly unicode: string
  readonly label: string
  readonly hexcode: string
  readonly group?: number
  readonly tags?: readonly string[]
}

// The component group (2) holds skin tones and hair alone, not emoji to choose.
const component = 2

// emojibase's lists joined: the member's language first, English words added (decision-20 point 3).
export const emojiEntries = (
  own: readonly Emojibase[],
  english: readonly Emojibase[],
): readonly EmojiEntry[] => {
  const inEnglish = new Map(english.map((each) => [each.hexcode, each]))
  return own
    .filter((each) => each.group !== undefined && each.group !== component)
    .map((each) => {
      const other = inEnglish.get(each.hexcode)
      const words = [each.label, ...(each.tags ?? []), other?.label ?? '', ...(other?.tags ?? [])]
      return { emoji: each.unicode, label: each.label, words: fold(words.join(' ')) }
    })
}

export const findEmoji = (entries: readonly EmojiEntry[], typed: string): readonly EmojiEntry[] => {
  const wanted = fold(typed)
  return wanted === '' ? entries : entries.filter((each) => each.words.includes(wanted))
}

// The picker's two tabs, and the key of "no colour".
export const pickerTab = { icons: 'icons', emoji: 'emoji' } as const
export const noHue = 'none'

// How many found are drawn: each icon is a module of its own.
// ponytail: the first 60 only; a virtual grid if members ask to browse them all.
export const shown = 60
