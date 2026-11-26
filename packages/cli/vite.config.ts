// The command-line client's build (decision-30): one ES module, `dist/homelab.mjs`, for Node 22 or later, the
// contract's schemas bundled in, Node's own modules left to Node.
import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    ssr: 'src/homelab.ts',
    target: 'node22',
    outDir: 'dist',
    minify: false,
    rolldownOptions: { output: { entryFileNames: 'homelab.mjs' } },
  },
  ssr: { noExternal: true },
})
