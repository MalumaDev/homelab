// What the desktop app's installers carry beside Electron (decision-31 point 2), staged in `build/`: the server
// compiled (vite.server.config.ts) with its npm packages installed as the image installs them, the browser client,
// the command-line client, and the official Node 26 that runs this script, which runs the server. Run by `make
// desktop` before electron-builder.
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = fileURLToPath(new URL('.', import.meta.url))
const packages = join(here, '..')
const build = join(here, 'build')
const run = (command: string, args: readonly string[], cwd = here) => {
  execFileSync(command, args, { cwd, stdio: 'inherit', shell: process.platform === 'win32' })
}

for (const each of ['deploy', 'client', 'agents', 'node'])
  rmSync(join(build, each), { recursive: true, force: true })
run('pnpm', ['exec', 'vite', 'build', '-c', 'vite.server.config.ts'])

// The server's production packages, flat and without links; the workspace's own are compiled into the server.
run('pnpm', [
  '--filter',
  '@homelab/server',
  'deploy',
  '--prod',
  '--config.node-linker=hoisted',
  join(build, 'deploy'),
])
const modules = join(build, 'server', 'node_modules')
cpSync(join(build, 'deploy', 'node_modules'), modules, { recursive: true })
rmSync(join(build, 'deploy'), { recursive: true, force: true })
rmSync(join(modules, '@homelab'), { recursive: true, force: true })
// better-sqlite3's prebuilt addon for this system only.
const prebuilds = join(modules, 'better-sqlite3', 'prebuilds')
if (existsSync(prebuilds))
  for (const each of readdirSync(prebuilds))
    if (!each.startsWith(`${process.platform}-${process.arch}`))
      rmSync(join(prebuilds, each), { recursive: true, force: true })

cpSync(join(packages, 'client', 'dist'), join(build, 'client'), { recursive: true })
mkdirSync(join(build, 'agents'), { recursive: true })
cpSync(join(packages, 'cli', 'dist', 'homelab.mjs'), join(build, 'agents', 'homelab.mjs'))
mkdirSync(join(build, 'node'), { recursive: true })
cpSync(process.execPath, join(build, 'node', process.platform === 'win32' ? 'node.exe' : 'node'))
console.log(`staged for ${process.platform}-${process.arch} with Node ${process.version}`)
