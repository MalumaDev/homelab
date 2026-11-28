// The desktop app's main process (S12, decision-31): it starts the unchanged server on the official Node beside
// it, on the computer's loopback address, and opens it in a window; it stops the server with the app. It holds
// connections to servers too, each opened in a window of its own with its own stored data (FR-G-26).
import { spawn, type ChildProcess } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  app,
  BrowserWindow,
  ipcMain,
  Menu,
  session,
  shell,
  type MenuItemConstructorOptions,
} from 'electron'

// The Node that runs the server, the server's entry, the clients it serves: those the installer carries beside the
// app (stage.ts), or the repository's for development and tests.
const resources = app.isPackaged ? process.resourcesPath : undefined
const node =
  process.env['HOMELAB_NODE'] ??
  (resources === undefined
    ? 'node'
    : join(resources, 'node', process.platform === 'win32' ? 'node.exe' : 'node'))
const entry =
  process.env['HOMELAB_SERVER_ENTRY'] ??
  (resources === undefined
    ? fileURLToPath(new URL('../../server/src/main.ts', import.meta.url))
    : join(resources, 'server', 'main.mjs'))
const packaged =
  resources === undefined
    ? {}
    : {
        NODE_ENV: 'production',
        HOMELAB_CLIENT_DIR: join(resources, 'client'),
        HOMELAB_AGENTS_DIR: join(resources, 'agents'),
      }
const preload = fileURLToPath(new URL('../src/preload.cjs', import.meta.url))
// ponytail: a fixed port; the person's own setting (FR-G-24) is still to come, before the exit (step 9).
const port = Number(process.env['HOMELAB_DESKTOP_PORT'] ?? '41780')
const address = `http://127.0.0.1:${String(port)}`
const local = 'local'

let server: ChildProcess | undefined
// This launch's secret, the window's only way in (FR-G-24): given to the server in its environment and to the window
// as a cookie with no date, so that neither keeps it in a file.
const secret = randomBytes(32).toString('base64url')

// The app's words, in Italian where the computer speaks it, else in English (the pages follow the server's).
const words = app.getLocale().startsWith('it')
  ? { connections: 'Connessioni', computer: 'Questo computer', manage: 'Gestisci le connessioni…' }
  : { connections: 'Connections', computer: 'This computer', manage: 'Manage connections…' }

// The servers the person added, kept in the app's folder; this computer's local mode is always there.
interface Connection {
  readonly id: string
  readonly name: string
  readonly url: string
}
const stored = () => join(app.getPath('userData'), 'connections.json')
const named = (name: unknown): string => {
  const given = typeof name === 'string' ? name.trim() : ''
  if (given === '' || given.length > 100) throw new Error('a name of 1 to 100 characters')
  return given
}
// A server's address, its origin: http or https only.
const origin = (url: unknown): string => {
  const parsed = new URL(typeof url === 'string' ? url : '')
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:')
    throw new Error('an http or https address')
  return parsed.origin
}
const field = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined
// What the file holds, each entry checked; a damaged file is an empty list.
const load = (): readonly Connection[] => {
  try {
    const read: unknown = JSON.parse(readFileSync(stored(), 'utf8'))
    return (Array.isArray(read) ? read : []).flatMap((each: unknown) => {
      const id = field(each, 'id')
      try {
        return typeof id === 'string' && /^[0-9a-f-]{36}$/.test(id)
          ? [{ id, name: named(field(each, 'name')), url: origin(field(each, 'url')) }]
          : []
      } catch {
        return []
      }
    })
  } catch {
    return []
  }
}
let connections: readonly Connection[] = []

const startServer = (): ChildProcess =>
  spawn(node, [entry], {
    // An IPC channel, so that letting go of it stops the server in order on every system (its main.ts).
    stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
    env: {
      ...process.env,
      ...packaged,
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

// No page gets Node. This computer's pages stay on its server, other addresses opening in the person's browser; a
// server's window goes where signing in takes it, as a browser would. No page is given the camera, the microphone
// or the like: copying to the clipboard only.
app.on('session-created', (created) => {
  created.setPermissionRequestHandler((_contents, permission, answer) => {
    answer(permission === 'clipboard-sanitized-write')
  })
})
app.on('web-contents-created', (_event, contents) => {
  contents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  contents.on('will-navigate', (event, url) => {
    const mine = contents.session === session.fromPartition(`persist:${local}`)
    if (mine ? new URL(url).origin !== address : !/^https?:/.test(url)) {
      event.preventDefault()
      if (/^https?:/.test(url)) void shell.openExternal(url)
    }
  })
})

// One window per connection, made when first opened and brought forward after; the managing page's own.
const windows = new Map<string, BrowserWindow>()
let manager: BrowserWindow | undefined
const window = (title: string, partition: string, withBridge = false) =>
  new BrowserWindow({
    width: 1280,
    height: 800,
    title,
    webPreferences: {
      partition,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      ...(withBridge ? { preload } : {}),
    },
  })
const open = async (id: string): Promise<void> => {
  const known = windows.get(id)
  if (known !== undefined) {
    known.show()
    known.focus()
    return
  }
  const connection = connections.find((each) => each.id === id)
  if (id !== local && connection === undefined) return
  const made = window(connection?.name ?? 'homelab', `persist:${id}`)
  windows.set(id, made)
  made.on('closed', () => {
    windows.delete(id)
  })
  await made.loadURL(connection?.url ?? address)
}
const manage = async (): Promise<void> => {
  if (manager !== undefined) {
    manager.focus()
    return
  }
  const made = window(words.connections, `persist:${local}`, true)
  manager = made
  made.on('closed', () => {
    manager = undefined
  })
  await made.loadURL(`${address}/connections`)
}

// The Connections menu: this computer, each server, and the page that manages them.
const menu = () => {
  const template: MenuItemConstructorOptions[] = [
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' as const }] : []),
    {
      label: words.connections,
      submenu: [
        {
          id: `open-${local}`,
          label: words.computer,
          click: () => {
            void open(local)
          },
        },
        ...connections.map((each) => ({
          id: `open-${each.id}`,
          label: each.name,
          click: () => {
            void open(each.id)
          },
        })),
        { type: 'separator' },
        {
          id: 'manage',
          label: words.manage,
          click: () => {
            void manage()
          },
        },
      ],
    },
    { role: 'editMenu' },
    { role: 'viewMenu' },
    { role: 'windowMenu' },
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}
// The stored data of connections no longer there: their folders go, now or, while a file is still held, at the next
// start.
const sweep = () => {
  const partitions = join(app.getPath('userData'), 'Partitions')
  const kept = new Set([local, ...connections.map((each) => each.id)])
  let found: readonly string[] = []
  try {
    found = readdirSync(partitions)
  } catch {
    return
  }
  for (const folder of found.filter((each) => !kept.has(each)))
    try {
      rmSync(join(partitions, folder), { recursive: true, force: true })
    } catch {
      // Held by the session still: gone at the next start.
    }
}
const save = (list: readonly Connection[]) => {
  connections = list
  writeFileSync(stored(), JSON.stringify(list, null, 2))
  menu()
}

// The page that manages connections, and it alone, changes them.
const handle = (channel: string, act: (...args: readonly unknown[]) => unknown) => {
  ipcMain.handle(channel, (event, ...args: readonly unknown[]) => {
    if (manager === undefined || event.sender !== manager.webContents)
      throw new Error('not the page that manages connections')
    return act(...args)
  })
}
handle('connections:list', () => connections)
handle('connections:add', (name, url) => {
  const added = { id: randomUUID(), name: named(name), url: origin(url) }
  save([...connections, added])
  return added
})
handle('connections:rename', (id, name) => {
  save(connections.map((each) => (each.id === id ? { ...each, name: named(name) } : each)))
  windows.get(String(id))?.setTitle(named(name))
})
// Removed with everything the app kept for it: its window, its sign-in and stored data, its folder.
handle('connections:remove', async (id) => {
  const gone = connections.find((each) => each.id === id)
  if (gone === undefined) return
  windows.get(gone.id)?.destroy()
  const kept = session.fromPartition(`persist:${gone.id}`)
  await kept.clearStorageData()
  await kept.clearCache()
  await kept.clearAuthCache()
  save(connections.filter((each) => each.id !== gone.id))
  sweep()
})
handle('connections:open', async (id) => open(String(id)))

// A collection of this computer moved onto a server (FR-G-27), done here with each side's own session: the server's
// collections where the person may create documents, or that they must sign in there first.
const connectionOf = (id: unknown): Connection => {
  const found = connections.find((each) => each.id === id)
  if (found === undefined) throw new Error('no such connection')
  return found
}
const refusal = async (answer: Response, what: string) =>
  new Error(`${what}: ${String(answer.status)} ${await answer.text().catch(() => '')}`)
handle('connections:targets', async (id) => {
  const connection = connectionOf(id)
  const answer = await session
    .fromPartition(`persist:${connection.id}`)
    .fetch(`${connection.url}/api/collections`)
  if (answer.status === 401) return { signIn: true }
  if (!answer.ok) throw await refusal(answer, 'the server did not list its collections')
  const listed: unknown = await answer.json()
  const all: unknown = field(listed, 'collections')
  return {
    collections: (Array.isArray(all) ? all : []).flatMap((each: unknown) =>
      field(each, 'archived') === false &&
      ['owner', 'admin', 'writer'].includes(String(field(each, 'role')))
        ? [{ id: String(field(each, 'id')), name: String(field(each, 'name')) }]
        : [],
    ),
  }
})
// Exported here, imported there, then archived here with the address it went to: nothing changes here until the
// server took it.
handle('connections:move', async (collectionId, connectionId, targetId) => {
  const connection = connectionOf(connectionId)
  const here = session.fromPartition(`persist:${local}`)
  const collection = encodeURIComponent(String(collectionId))
  const target = encodeURIComponent(String(targetId))
  const exported = await here.fetch(`${address}/api/collections/${collection}/export`)
  if (!exported.ok) throw await refusal(exported, 'the collection was not exported')
  const imported = await session
    .fromPartition(`persist:${connection.id}`)
    .fetch(`${connection.url}/api/collections/${target}/import`, {
      method: 'POST',
      headers: { 'content-type': 'application/zip' },
      body: Buffer.from(await exported.arrayBuffer()),
    })
  if (!imported.ok) throw await refusal(imported, 'the server did not import the collection')
  const to = `${connection.url}/collections/${target}`
  const moved = await here.fetch(`${address}/api/collections/${collection}/moved`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ to }),
  })
  if (!moved.ok) throw await refusal(moved, 'imported, but not marked as moved here')
  return to
})

const start = async (): Promise<void> => {
  connections = load()
  sweep()
  menu()
  server = startServer()
  server.once('exit', () => {
    server = undefined
    app.quit()
  })
  await ready()
  await session.fromPartition(`persist:${local}`).cookies.set({
    url: address,
    name: 'homelab_desktop',
    value: secret,
    httpOnly: true,
    sameSite: 'strict',
  })
  await open(local)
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

app.whenReady().then(start, (error: unknown) => {
  console.error(error)
  app.quit()
})
