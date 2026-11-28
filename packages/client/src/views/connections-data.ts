// The desktop app's connections (FR-G-26): the servers it opens, each in a window of its own with its own sign-in
// and stored data, and this computer's local mode; listed and changed through the bridge the app gives the page
// that manages them, and nowhere else.

export interface Connection {
  readonly id: string
  readonly name: string
  // The server's address, its origin.
  readonly url: string
}

export interface DesktopBridge {
  readonly list: () => Promise<readonly Connection[]>
  readonly add: (name: string, url: string) => Promise<Connection>
  readonly rename: (id: string, name: string) => Promise<void>
  readonly remove: (id: string) => Promise<void>
  readonly open: (id: string) => Promise<void>
}

// This computer's local mode, always there, never renamed or removed.
export const localConnection = 'local'

export const connectionFields = { name: 'name', url: 'url' } as const
export const connectionsKey = ['connections']
export const addressHint = 'https://kb.example.org'

// The bridge, on the page the desktop app opens to manage its connections only.
export const desktopBridge = (): DesktopBridge | undefined => {
  const bridge: unknown = Reflect.get(window, 'homelabDesktop')
  return typeof bridge === 'object' && bridge !== null && 'list' in bridge
    ? // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- given by the app's own preload, whose shape is this interface
      (bridge as DesktopBridge)
    : undefined
}
