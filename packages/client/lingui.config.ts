// Interface texts in English and Italian, English first (FR-G-13, NFR-021, decision-6).
import { defineConfig } from '@lingui/cli'
import { formatter } from '@lingui/format-po'

export default defineConfig({
  sourceLocale: 'en',
  locales: ['en', 'it'],
  catalogs: [{ path: '<rootDir>/src/i18n/locales/{locale}', include: ['<rootDir>/src'] }],
  // Files without line numbers, so that moving code does not put the catalogs out of sync.
  format: formatter({ lineNumbers: false }),
})
