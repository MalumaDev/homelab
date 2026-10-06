// Two kinds of test run here (testing.md §2): node for the server, contracts and checks; a real
// Chromium for the client's components (decision-12).
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'node',
          include: ['packages/*/src/**/*.test.ts', 'tools/**/*.test.ts'],
        },
      },
      {
        extends: './packages/client/vite.config.ts',
        test: {
          name: 'browser',
          include: ['packages/client/src/**/*.test.tsx'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
})
