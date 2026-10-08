// What every story runs inside: the app's styles, its languages and its light or dark theme; axe fails
// a story with any WCAG 2.2 AA violation (decision-18 point 2, NFR-020).
import { i18n } from '@lingui/core'
import { I18nProvider } from '@lingui/react'
import type { Preview } from '@storybook/react-vite'
import { I18nProvider as AriaI18nProvider } from 'react-aria-components'
import { activate } from '../src/i18n/i18n.ts'
import { applyTheme } from '../src/shell/theme.ts'
import '../src/ui/app.css'

const preview: Preview = {
  parameters: {
    a11y: {
      test: 'error',
      options: {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      },
    },
  },
  globalTypes: {
    language: {
      description: 'Interface language',
      toolbar: { title: 'Language', items: ['en', 'it'], dynamicTitle: true },
    },
    theme: {
      description: 'Light or dark',
      toolbar: { title: 'Theme', items: ['light', 'dark'], dynamicTitle: true },
    },
  },
  initialGlobals: { language: 'en', theme: 'light' },
  loaders: [
    async ({ globals }) => {
      await activate(globals.language === 'it' ? 'it' : 'en')
      return {}
    },
  ],
  decorators: [
    (Story, { globals }) => {
      applyTheme(globals.theme === 'dark' ? 'dark' : 'light')
      return (
        <I18nProvider i18n={i18n}>
          <AriaI18nProvider locale={globals.language === 'it' ? 'it' : 'en'}>
            <Story />
          </AriaI18nProvider>
        </I18nProvider>
      )
    },
  ],
}

export default preview
