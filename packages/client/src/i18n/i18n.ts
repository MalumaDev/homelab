// Loads and activates a language's texts; the page follows it (frontend.md §4, FR-G-13).
import type { Language } from '@homelab/contract/identity'
import { i18n } from '@lingui/core'

const catalogs = {
  en: async () => import('./locales/en.po'),
  it: async () => import('./locales/it.po'),
} as const

export const activate = async (language: Language): Promise<void> => {
  const { messages } = await catalogs[language]()
  i18n.loadAndActivate({ locale: language, messages })
  document.documentElement.lang = language
}
