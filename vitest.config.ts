// Three kinds of test run here (testing.md §2): node for the server, contracts and checks; a real
// Chromium for the client's components (decision-12); and the client's stories, each one a test with axe
// (decision-18).
import { fileURLToPath } from 'node:url'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

// A fresh object per project: Vitest names each instance after the project it belongs to.
const browser = () => ({
  enabled: true,
  headless: true,
  provider: playwright(),
  instances: [{ browser: 'chromium' as const }],
})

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
          browser: browser(),
        },
      },
      {
        extends: './packages/client/vite.config.ts',
        // From the client's folder, where Storybook resolves React and the stories.
        root: fileURLToPath(new URL('./packages/client', import.meta.url)),
        plugins: [
          storybookTest({
            configDir: fileURLToPath(new URL('./packages/client/.storybook', import.meta.url)),
          }),
        ],
        // Bundled before the run, so that Vite does not find them midway and reload the tests.
        optimizeDeps: {
          include: [
            'react-aria-components',
            '@lingui/core',
            '@lingui/react',
            'zod',
            'storybook/test',
            'lucide-react/dynamic.mjs',
            '@tanstack/react-query',
            '@tanstack/react-router',
            // The editor's (decision-21).
            'yjs',
            '@tiptap/core',
            '@tiptap/react',
            '@tiptap/pm/state',
            '@tiptap/pm/view',
            '@tiptap/pm/model',
            '@tiptap/suggestion',
            '@tiptap/extension-collaboration',
            '@tiptap/extension-collaboration-caret',
            '@tiptap/starter-kit',
            '@tiptap/extension-code-block-lowlight',
            '@tiptap/extension-highlight',
            '@tiptap/extension-link',
            '@tiptap/extension-list',
            '@tiptap/extension-mention',
            '@tiptap/extension-subscript',
            '@tiptap/extension-superscript',
            '@tiptap/extension-table',
            '@tiptap/extension-text-align',
            '@tiptap/extension-text-style',
            '@tiptap/y-tiptap',
            '@tiptap/static-renderer/pm/react',
            '@tiptap/static-renderer/pm/html-string',
            'lowlight',
          ],
        },
        test: { name: 'stories', browser: browser() },
      },
    ],
  },
})
