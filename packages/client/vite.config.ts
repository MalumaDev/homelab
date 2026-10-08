// The browser client's build (decision-6, decision-14).
import { readFileSync } from 'node:fs'
import { getConfig } from '@lingui/conf'
import { fileURLToPath } from 'node:url'
import { lingui, linguiTransformerBabelPreset } from '@lingui/vite-plugin'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Client and server ship as one release; the client knows which (NFR-044).
const server: unknown = JSON.parse(
  readFileSync(new URL('../server/package.json', import.meta.url), 'utf8'),
)
const release =
  typeof server === 'object' && server !== null ? String(Reflect.get(server, 'version')) : ''

// Absolute paths, so that the configuration also works from the repository root (vitest.config.ts).
const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url))
const linguiConfig = { configPath: here('./lingui.config.ts') }

export default defineConfig({
  define: { 'import.meta.env.VITE_RELEASE': JSON.stringify(release) },
  plugins: [
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
      addExtensions: true,
      routesDirectory: here('./src/routes'),
      generatedRouteTree: here('./src/routeTree.gen.ts'),
    }),
    react(),
    // The utility classes the components use, over the product's tokens (decision-17).
    tailwindcss(),
    // A build with a missing translation fails (NFR-021).
    lingui({ failOnMissing: true, ...linguiConfig }),
    // The macro plugin is handed its configuration, since it would look for it from the working directory.
    babel({
      presets: [
        linguiTransformerBabelPreset({ linguiConfig: getConfig(linguiConfig) }, linguiConfig),
      ],
    }),
  ],
  server: {
    proxy: { '/api': 'http://localhost:8080', '/auth': 'http://localhost:8080' },
  },
})
