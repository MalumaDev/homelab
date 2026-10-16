// A document open in real time (FR-C-03 to FR-C-05, FR-C-12; decision-2, decision-21): its Yjs state and the
// connection that keeps it in step with the server, what the bar above it says, and who else is here. A
// container hook. Each connection asks for a ticket of its own, so a reconnection asks again.
import {
  HocuspocusProvider,
  HocuspocusProviderWebsocket,
  WebSocketStatus,
} from '@hocuspocus/provider'
import { useEffect, useState } from 'react'
import * as Y from 'yjs'
import { api } from '../api/client.ts'
import { saveStatus } from './save-status.ts'
import type { Other, SaveStatus } from '../views/editor/docbar.tsx'

export interface Collab {
  readonly document: Y.Doc
  readonly provider: HocuspocusProvider | undefined
  readonly status: SaveStatus
  readonly readOnly: boolean
  readonly others: readonly Other[]
  // How many times the server said a change from outside was merged in (FR-C-06).
  readonly outsideChanges: number
  // Whether the document has its whole state from the server: comments' passages are resolved only then
  // (decision-26 point 6).
  readonly synced: boolean
  // How many times the server said the document's comments changed (decision-26 point 5).
  readonly commentChanges: number
}

const userOf = (state: unknown): { memberId: string; name: string; agent: boolean } | undefined => {
  const user: unknown =
    typeof state === 'object' && state !== null ? Reflect.get(state, 'user') : undefined
  if (typeof user !== 'object' || user === null) return undefined
  const name: unknown = Reflect.get(user, 'name')
  const id: unknown = Reflect.get(user, 'id')
  return typeof name === 'string'
    ? {
        memberId: typeof id === 'string' ? id : '',
        name,
        agent: Reflect.get(user, 'agent') === true,
      }
    : undefined
}

// Mounted once per document (the route gives it the document as its key), so its Yjs state is its own.
export const useCollab = (
  documentId: string,
  me: { readonly name: string; readonly color: string },
): Collab => {
  const [document] = useState(() => new Y.Doc())
  const [provider, setProvider] = useState<HocuspocusProvider>()
  const [connected, setConnected] = useState(false)
  const [unsynced, setUnsynced] = useState(0)
  // Unknown until a ticket says: the document is opening, and takes no typing meanwhile (AC-C-09-3).
  const [readOnly, setReadOnly] = useState<boolean>()
  const [lostEdit, setLostEdit] = useState(false)
  const [others, setOthers] = useState<readonly Other[]>([])
  const [outsideChanges, setOutsideChanges] = useState(0)
  const [synced, setSynced] = useState(false)
  const [commentChanges, setCommentChanges] = useState(0)
  // How far the server has stored this client's changes (AC-C-09-2).
  const [stored, setStored] = useState(0)

  useEffect(() => {
    // The connection made here and opened once: a provider that makes its own connects it twice as it starts,
    // and the second attempt closes the first a second later, which the server sees as everyone leaving.
    const socket = new HocuspocusProviderWebsocket({
      url: `${window.location.origin.replace(/^http/, 'ws')}/api/collab`,
      autoConnect: false,
    })
    const opened: HocuspocusProvider = new HocuspocusProvider({
      websocketProvider: socket,
      name: documentId,
      document,
      token: async () => {
        const ticket = await api.collab(documentId)
        setReadOnly(ticket.readOnly)
        return ticket.token
      },
      // Known to the editor once it is open, for the cursors of others.
      onStatus: ({ status }) => {
        setConnected(status === WebSocketStatus.Connected)
        setProvider(opened)
      },
      onSynced: () => {
        setSynced(true)
      },
      onUnsyncedChanges: ({ number }) => {
        setUnsynced(number)
      },
      // The server says the right to write is gone (FR-C-12).
      onStateless: ({ payload }) => {
        if (payload.includes('read-only')) {
          setReadOnly(true)
          setLostEdit(true)
        }
        if (payload.includes('outside-change')) setOutsideChanges((count) => count + 1)
        if (payload.includes('"comments"')) setCommentChanges((count) => count + 1)
        if (payload.includes('"stored"')) {
          const clocks: unknown = Reflect.get(Object(JSON.parse(payload)), 'clocks')
          const clock: unknown = Reflect.get(Object(clocks), String(document.clientID))
          if (typeof clock === 'number') setStored((was) => Math.max(was, clock))
        }
      },
      onAwarenessChange: ({ states }) => {
        setOthers(
          states.flatMap((state) => {
            const user = userOf(state)
            return state.clientId === document.clientID || user === undefined
              ? []
              : [{ id: state.clientId, ...user }]
          }),
        )
      },
    })
    opened.setAwarenessField('user', { name: me.name, color: me.color, agent: false })
    opened.attach()
    void socket.connect()
    return () => {
      opened.destroy()
      socket.destroy()
    }
  }, [documentId, document, me.name, me.color])

  useEffect(
    () => () => {
      document.destroy()
    },
    [document],
  )

  const status: SaveStatus = saveStatus({
    lostEdit,
    known: readOnly !== undefined,
    connected,
    readOnly: readOnly ?? true,
    unsynced,
    own: Y.decodeStateVector(Y.encodeStateVector(document)).get(document.clientID) ?? 0,
    stored,
  })
  return {
    document,
    provider,
    status,
    readOnly: readOnly ?? true,
    others,
    outsideChanges,
    synced,
    commentChanges,
  }
}

// A member's colour for their cursor and name in others' editors: dark enough for white text (4.5:1), the same
// for them everywhere, from their identifier (FR-C-04).
const cursorColours = ['#6d3fc0', '#9a4f00', '#1f6f5c', '#b3261e', '#2450d8', '#7a4f8a'] as const

export const cursorColour = (memberId: string): string => {
  let sum = 0
  for (const char of memberId) sum = (sum * 31 + (char.codePointAt(0) ?? 0)) % 9973
  return cursorColours[sum % cursorColours.length] ?? '#2450d8'
}
