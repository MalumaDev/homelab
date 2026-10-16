// Real-time clients for the server's tests (decision-2): members' browsers connected through Hocuspocus's
// own provider, and what they type, as the editor's binding would.
import type { Channel } from '../content/notifications.ts'
import { HocuspocusProvider } from '@hocuspocus/provider'
import * as Y from 'yjs'
import { field, onCleanup } from './app.ts'
import { team } from './team.ts'

const providers: HocuspocusProvider[] = []

// A client a test made itself, closed with the others when the test ends.
export const closedAtEnd = (provider: HocuspocusProvider): void => {
  providers.push(provider)
}

// Until it holds, or fail after two seconds (or the time given).
export const eventually = async (
  check: () => boolean | Promise<boolean>,
  within = 2000,
): Promise<void> => {
  const until = Date.now() + within
  while (!(await check())) {
    if (Date.now() > until) throw new Error(`not within ${String(within / 1000)} seconds`)
    await new Promise((resolve) => {
      setTimeout(resolve, 20)
    })
  }
}

// A paragraph typed at the end of a document's shared fragment, as the editor's binding would.
export const type = (doc: Y.Doc, words: string): void => {
  const paragraph = new Y.XmlElement('paragraph')
  paragraph.insert(0, [new Y.XmlText(words)])
  doc.getXmlFragment('default').push([paragraph])
}
export const holds = (doc: Y.Doc, words: string): boolean =>
  doc.getXmlFragment('default').toJSON().includes(words)

// A team's server listening on a port, with members' browsers connected to its documents in real time.
export const collab = async (
  settings: Readonly<Record<string, string>> = {},
  now: () => Date = () => new Date(),
  channels: readonly Channel[] = [],
) => {
  const context = await team(settings, now, channels)
  const { as, call, server } = context
  const address = await server.listen({ host: '127.0.0.1', port: 0 })
  // Clients gone and the server closed before the test's database is: Vitest runs `afterEach`, where the
  // database closes, before `onTestFinished`, so this goes with the database's cleanups, which run last first.
  onCleanup(async () => {
    for (const each of providers.splice(0)) each.destroy()
    await server.close()
  })
  const url = `${address.replace('http', 'ws')}/api/collab`
  const ticket = async (account: string, document: string) =>
    call(as(account), 'POST', `/api/documents/${document}/collab`)
  // A member's browser connected to a document; told when it may no longer write.
  const connect = async (account: string, document: string) => {
    const answer = await ticket(account, document)
    const doc = new Y.Doc()
    const told: string[] = []
    const failed: string[] = []
    const provider = new HocuspocusProvider({
      url,
      name: document,
      document: doc,
      token: String(field(answer.json(), 'token')),
      onStateless: ({ payload }) => {
        told.push(payload)
      },
      onAuthenticationFailed: ({ reason }) => {
        failed.push(reason)
      },
    })
    providers.push(provider)
    await eventually(() => provider.isSynced)
    return { doc, provider, told, failed }
  }
  const body = async (account: string, document: string) =>
    String(field((await call(as(account), 'GET', `/api/documents/${document}`)).json(), 'body'))
  return { ...context, url, ticket, connect, body }
}
