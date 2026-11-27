// The desktop app's main process (decision-31): one ES module, `dist/main.mjs`, for the Node inside Electron,
// Electron and Node's own modules left to it.
import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    ssr: 'src/main.ts',
    target: 'node24',
    outDir: 'dist',
    minify: false,
    rolldownOptions: { external: ['electron'], output: { entryFileNames: 'main.mjs' } },
  },
  ssr: { noExternal: true },
})
