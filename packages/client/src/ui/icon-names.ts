// Every Lucide icon's name, and emojibase's names in the member's language (FR-B-20, decision-20 point 3):
// loaded only when the picker opens, as chunks of their own.
import type { Language } from '@homelab/contract/identity'
import { emojiEntries, type EmojiEntry } from './icon-search.ts'

export const loadIconNames = async (): Promise<readonly string[]> =>
  (await import('lucide-react/dynamic.mjs')).iconNames

const lists = {
  en: async () => (await import('emojibase-data/en/compact.json')).default,
  it: async () => (await import('emojibase-data/it/compact.json')).default,
} as const

export const loadEmoji = async (language: Language): Promise<readonly EmojiEntry[]> => {
  const [own, english] = await Promise.all([lists[language](), lists.en()])
  return emojiEntries(own, english)
}
