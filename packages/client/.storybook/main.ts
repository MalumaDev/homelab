// The component catalogue (decision-18): every state of every view, built with the client's own Vite
// configuration; a development tool only, never in the product.
import { fileURLToPath } from 'node:url'
import type { StorybookConfig } from '@storybook/react-vite'
import { mergeConfig, type InlineConfig } from 'vite'

const review = process.env.CATALOGUE_REVIEW === '1'

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.tsx'],
  // The build published for the owner's review leaves out the testing addons, which run in make check.
  addons: review ? [] : ['@storybook/addon-a11y', '@storybook/addon-vitest'],
  framework: { name: '@storybook/react-vite', options: {} },
  // The published catalogue holds only the Lucide icons the stories draw (catalogue-icons.tsx).
  // oxlint-disable-next-line typescript/prefer-readonly-parameter-types -- Vite's configuration type holds mutable parts of its own
  viteFinal: (vite: Readonly<InlineConfig>) =>
    review
      ? mergeConfig(vite, {
          resolve: {
            alias: {
              'lucide-react/dynamic.mjs': fileURLToPath(
                new URL('./catalogue-icons.tsx', import.meta.url),
              ),
            },
          },
        })
      : vite,
  core: { disableTelemetry: true },
}

export default config
