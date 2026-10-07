// The component catalogue (decision-18): every state of every view, built with the client's own Vite
// configuration; a development tool only, never in the product.
import type { StorybookConfig } from '@storybook/react-vite'

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.tsx'],
  // The build published for the owner's review leaves out the testing addons, which run in make check.
  addons:
    process.env.CATALOGUE_REVIEW === '1'
      ? []
      : ['@storybook/addon-a11y', '@storybook/addon-vitest'],
  framework: { name: '@storybook/react-vite', options: {} },
  core: { disableTelemetry: true },
}

export default config
