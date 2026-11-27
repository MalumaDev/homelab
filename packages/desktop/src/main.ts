// The desktop app's main process (S12, decision-31): it starts the unchanged server on the official Node beside
// it, on the computer's loopback address, and opens it in a window; it stops the server with the app.
import { spawn, type ChildProcess } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { app, BrowserWindow, session, shell } from 'electron'

// The Node that runs the server, the server's entry and where it keeps its data: the packaged app's own, or these
// for development and tests (step 8 packages them).
const node = process.env['HOMELAB_NODE'] ?? 'node'
const entry =
  process.env['HOMELAB_SERVER_ENTRY'] ??
  fileURLToPath(new URL('../../server/src/main.ts', import.meta.url))
// ponytail: a fixed port, the person's setting in step 5 (FR-G-24).
const port = Number(process.env['HOMELAB_DESKTOP_PORT'] ?? '41780')
const address = `http://127.0.0.1:${String(port)}`

let server: ChildProcess | undefined
// This launch's secret, the window's only way in (FR-G-24): given to the server in its environment and to the window
// as a cookie with no date, so that neither keeps it in a file.
const secret = randomBytes(32).toString('base64url')

const startServer = (): ChildProcess =>
  spawn(node, [entry], {
    // An IPC channel, so that letting go of it stops the server in order on every system (its main.ts).
    stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
    env: {
      ...process.env,
      HOMELAB_DESKTOP: 'true',
      HOMELAB_DESKTOP_SECRET: secret,
      HOMELAB_HOST: '127.0.0.1',
      HOMELAB_PORT: String(port),
      HOMELAB_PUBLIC_URL: address,
      HOMELAB_DATA_DIR:
        process.env['HOMELAB_DESKTOP_DATA'] ?? join(app.getPath('userData'), 'data'),
      HOMELAB_LOG_LEVEL: 'warn',
    },
  })

// Ready once it answers its liveness check, or never within the time given.
const ready = async (within = 30_000): Promise<void> => {
  const until = Date.now() + within
  while (Date.now() < until) {
    const live = await fetch(`${address}/health/live`).then(
      (answer) => answer.ok,
      () => false,
    )
    if (live) return
    await new Promise((resolve) => {
      setTimeout(resolve, 200)
    })
  }
  throw new Error(`the server did not start at ${address}`)
}

// No page gets Node or leaves the server's address: other addresses open in the person's browser.
app.on('web-contents-created', (_event, contents) => {
  contents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  contents.on('will-navigate', (event, url) => {
    if (new URL(url).origin !== address) {
      event.preventDefault()
      if (/^https?:/.test(url)) void shell.openExternal(url)
    }
  })
})

const open = async (): Promise<void> => {
  server = startServer()
  server.once('exit', () => {
    server = undefined
    app.quit()
  })
  await ready()
  await session.fromPartition('persist:local').cookies.set({
    url: address,
    name: 'homelab_desktop',
    value: secret,
    httpOnly: true,
    sameSite: 'strict',
  })
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    title: 'homelab',
    webPreferences: {
      partition: 'persist:local',
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  })
  await window.loadURL(address)
}

app.on('window-all-closed', () => {
  app.quit()
})

// The server stopped before the app ends: the channel let go, its exit waited for, a few seconds at most.
app.on('will-quit', (event) => {
  const running = server
  if (running === undefined) return
  event.preventDefault()
  running.removeAllListeners('exit')
  const done = () => {
    server = undefined
    app.quit()
  }
  running.once('exit', done)
  setTimeout(() => {
    running.kill()
  }, 10_000).unref()
  running.disconnect()
})

app.whenReady().then(open, (error: unknown) => {
  console.error(error)
  app.quit()
})
