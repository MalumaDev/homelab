// The desktop app's connections (FR-G-26): the servers it opens, each in a window of its own with its own sign-in
// and stored data, and this computer's local mode; listed and changed through the bridge the app gives the page
// that manages them, and nowhere else.

export interface Connection {
  readonly id: string
  readonly name: string
  // The server's address, its origin.
  readonly url: string
}

// Where on a server a collection may move: its collections where the person may create documents, or that they
// must sign in there first (FR-G-27).
export type MoveTargets =
  | { readonly collections: readonly { readonly id: string; readonly name: string }[] }
  | { readonly signIn: true }

export interface DesktopBridge {
  readonly list: () => Promise<readonly Connection[]>
  readonly add: (name: string, url: string) => Promise<Connection>
  readonly rename: (id: string, name: string) => Promise<void>
  readonly remove: (id: string) => Promise<void>
  readonly open: (id: string) => Promise<void>
  readonly targets: (id: string) => Promise<MoveTargets>
  // The port agents reach this computer at while the app is open, and changing it (FR-G-24).
  readonly port: () => Promise<number>
  readonly setPort: (port: number) => Promise<void>
  // The collection exported here, imported there, and archived here with a link: the address it went to.
  readonly move: (collectionId: string, connectionId: string, targetId: string) => Promise<string>
}

// This computer's local mode, always there, never renamed or removed.
export const localConnection = 'local'

export const connectionFields = { name: 'name', url: 'url', port: 'port' } as const
export const portRange = { min: 1024, max: 65_535 } as const
export const loopback = 'http://127.0.0.1:'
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
