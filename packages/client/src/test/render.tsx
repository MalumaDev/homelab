// Renders a view as the app does (with its language) and runs the accessibility check
// (testing.md §2; NFR-020).
import type { Language } from '@homelab/contract/identity'
import { i18n } from '@lingui/core'
import { I18nProvider } from '@lingui/react'
import axe from 'axe-core'
import type { ReactNode } from 'react'
import { render } from 'vitest-browser-react'
import { activate } from '../i18n/i18n.ts'
import '../ui/base.css'

export const show = async (view: ReactNode, language: Language = 'en') => {
  await activate(language)
  return render(<I18nProvider i18n={i18n}>{view}</I18nProvider>)
}

// WCAG 2.2 AA, as decision-12 point 2 asks; an empty list means no violation.
export const accessibilityViolations = async (): Promise<string[]> => {
  const result = await axe.run(document.body, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
  })
  return result.violations.map((violation) => `${violation.id}: ${violation.help}`)
}
