// The unchanged server for the desktop app's installers (decision-31 point 2): its source and the workspace's own
// packages compiled to JavaScript in `build/server`, since Node strips TypeScript's types nowhere under
// `node_modules`; every npm package stays outside, installed beside it as the image installs it.
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    ssr: true,
    target: 'node26',
    outDir: 'build/server',
    emptyOutDir: true,
    minify: false,
    rolldownOptions: {
      // Every bare name but the workspace's own: npm's packages and Node's.
      external: (id) => /^[^./\\]/.test(id) && !/^[a-z]:/i.test(id) && !id.startsWith('@homelab/'),
      // The search worker beside the server, which starts it by its file (decision-32).
      input: {
        main: fileURLToPath(new URL('../server/src/main.ts', import.meta.url)),
        'search-worker': fileURLToPath(
          new URL('../server/src/search/search-worker.ts', import.meta.url),
        ),
      },
      output: { entryFileNames: '[name].mjs', chunkFileNames: '[name]-[hash].mjs' },
    },
  },
  ssr: { noExternal: [/^@homelab\//] },
})
