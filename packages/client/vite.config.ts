// The browser client's build (decision-6, decision-14).
import { createReadStream, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { getConfig } from '@lingui/conf'
import { fileURLToPath } from 'node:url'
import { lingui, linguiTransformerBabelPreset } from '@lingui/vite-plugin'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Client and server ship as one release; the client knows which (NFR-044).
const server: unknown = JSON.parse(
  readFileSync(new URL('../server/package.json', import.meta.url), 'utf8'),
)
const release =
  typeof server === 'object' && server !== null ? String(Reflect.get(server, 'version')) : ''

// Absolute paths, so that the configuration also works from the repository root (vitest.config.ts).
const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url))
const linguiConfig = { configPath: here('./lingui.config.ts') }

// Twemoji's drawings at /emoji/<code points>.svg, from the pinned release, served from our own origin and
// never fetched from elsewhere (decision-20): copied into the build, and served as they are while developing.
const emojiDir = here('./node_modules/twemoji/assets/svg')
// The published review catalogue holds only the drawings its stories show, to stay within what one publish
// holds; the product holds them all.
const catalogueEmoji = [
  '1f680',
  '1f44b-1f3fd',
  '1f1ee-1f1f9',
  '1f469-200d-1f4bb',
  '2764',
  '1f44d',
  '1f389',
  '2753',
].map((name) => `${name}.svg`)
const emojiName = /^\/([0-9a-f]+(-[0-9a-f]+)*\.svg)$/
const twemoji = (): Plugin => ({
  name: 'twemoji',
  configureServer: (dev) => {
    dev.middlewares.use('/emoji', (request, response, next) => {
      const name = emojiName.exec(request.url ?? '')?.[1]
      if (name === undefined) {
        next()
        return
      }
      response.setHeader('content-type', 'image/svg+xml')
      createReadStream(join(emojiDir, name))
        .on('error', () => {
          next()
        })
        .pipe(response)
    })
  },
  generateBundle() {
    const names = process.env['CATALOGUE_REVIEW'] === '1' ? catalogueEmoji : readdirSync(emojiDir)
    for (const name of names) {
      this.emitFile({
        type: 'asset',
        fileName: `emoji/${name}`,
        source: readFileSync(join(emojiDir, name)),
      })
    }
  },
})

// An exported document's stylesheet (FR-B-24, decision-24 point 3): the tokens, the document's styles and the
// page's own, as written, read by the server when it makes the file. In the build only; the server reads it
// from there, and an export from a server without it is plain.
const exportStyles = (): Plugin => ({
  name: 'export-styles',
  generateBundle() {
    this.emitFile({
      type: 'asset',
      fileName: 'export.css',
      source: ['tokens.css', 'document.css', 'export.css']
        .map((name) => readFileSync(here(`./src/ui/${name}`), 'utf8'))
        .join('\n'),
    })
  },
})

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
    twemoji(),
    exportStyles(),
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
    // Real-time editing's WebSocket (`/api/collab`) passed on too, or the editor never opens through Vite.
    proxy: {
      '/api': { target: 'http://localhost:8080', ws: true },
      '/auth': 'http://localhost:8080',
    },
  },
})
