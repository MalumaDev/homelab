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

// Bundled before a browser project's run, so that Vite does not find them midway and reload the tests. What the
// workspace's packages depend on, and the client not directly, is named through them (`a > b`): named
// alone, Vite cannot resolve it from the client and finds it midway after all (S3a step 9).
const prebundled = [
  'react-aria-components',
  '@lingui/core',
  '@lingui/react',
  // What vitest-browser-react renders with.
  'react-dom/client',
  '@homelab/contract > zod',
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
  '@homelab/editor-schema > @tiptap/starter-kit',
  '@homelab/editor-schema > @tiptap/extension-code-block-lowlight',
  '@homelab/editor-schema > @tiptap/extension-highlight',
  '@homelab/editor-schema > @tiptap/extension-link',
  '@homelab/editor-schema > @tiptap/extension-list',
  '@homelab/editor-schema > @tiptap/extension-mention',
  '@homelab/editor-schema > @tiptap/extension-subscript',
  '@homelab/editor-schema > @tiptap/extension-superscript',
  '@homelab/editor-schema > @tiptap/extension-table',
  '@homelab/editor-schema > @tiptap/extension-text-align',
  '@homelab/editor-schema > @tiptap/extension-text-style',
  '@tiptap/y-tiptap',
  '@tiptap/static-renderer/pm/react',
  '@tiptap/static-renderer/pm/html-string',
  '@homelab/editor-schema > lowlight',
]

export default defineConfig({
  test: {
    // Each browser project's server on a port below 49152: Vitest's own 63315 falls in the ports Windows reserves
    // for Hyper-V once Docker or WSL runs (`listen EACCES ::1:63315`), and those ranges move from one start to the
    // next.
    projects: [
      {
        test: {
          name: 'node',
          include: ['packages/*/src/**/*.test.ts', 'tools/**/*.test.ts'],
        },
      },
      {
        extends: './packages/client/vite.config.ts',
        // From the client's folder, where its dependencies resolve and can be bundled before the run.
        root: fileURLToPath(new URL('./packages/client', import.meta.url)),
        test: {
          name: 'browser',
          include: ['src/**/*.test.tsx'],
          browser: browser(),
          api: { port: 41735 },
        },
        optimizeDeps: { include: prebundled },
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
        optimizeDeps: { include: prebundled },
        test: { name: 'stories', browser: browser(), api: { port: 41736 } },
      },
    ],
  },
})
