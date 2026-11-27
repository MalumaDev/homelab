// Real-time editing (components.md `content`; FR-C-03, FR-C-05, FR-C-12; decision-2, decision-21): Hocuspocus
// on Fastify's port through @fastify/websocket. A member asks for a ticket over their session; the ticket opens
// one document once, for a minute, read-only for whoever may not write it. Every change is checked against the
// member's right at that moment: once it is gone, the connection turns read-only and the client is told. The
// Yjs state is the stored form; the editor's JSON and its markdown are made from it whenever it is stored. A git
// collection's documents hold the git profile, open from their file when no state is kept, and each version is
// a commit (decision-25 point 5).
import { randomBytes } from 'node:crypto'
import { errorResponse } from '@homelab/contract/errors'
import { attachmentsIn } from '@homelab/editor-schema/attachments'
import { fromMarkdown, toMarkdown } from '@homelab/editor-schema/markdown'
import { fullProfile, gitProfile, type Profile } from '@homelab/editor-schema/profiles'
import { applyMerged, mergeDocuments, type Overlap } from '@homelab/editor-schema/merge'
import { fromYDoc, toYDoc } from '@homelab/editor-schema/state'
import type { WebSocket } from '@fastify/websocket'
import { Hocuspocus, isTransactionOrigin } from '@hocuspocus/server'
import type { JSONContent } from '@tiptap/core'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import * as Y from 'yjs'
import { z } from 'zod'
import { documentAt, endExpiredLocks } from '../access/places.ts'
import { httpError, type App } from '../app.ts'
import { referTo } from '../content/attachments.ts'
import { contentOf } from '../content/document-content.ts'
import type { Config } from '../config/config.ts'
import { inGit } from '../git/parts.ts'
import type { GitDocuments } from '../git/tree-recorder.ts'
import { emergencyOf, type Member } from '../identity/identity.ts'
import { insertVersion, memberOf, recordVersion, type Author } from './versions.ts'
import { withAudit } from '../audit/audit.ts'
import type { DB } from '../storage/database-types.ts'

const byId = z.object({ id: z.string() })

// What reads a document as it is now, where it is open in real time (the share page, the export: FR-B-24).
export type LiveContent = (documentId: string) => JSONContent | undefined

const ticketLife = 60_000

interface Context {
  readonly member: Member
}

const isContext = (value: unknown): value is Context =>
  typeof value === 'object' && value !== null && typeof Reflect.get(value, 'member') === 'object'

// Who may change a document now: an editor of it, and not while it is in the trash (FR-B-07).
const mayWrite = (found: Readonly<NonNullable<Awaited<ReturnType<typeof documentAt>>>>): boolean =>
  found.rights.edit && found.located.status !== 'trashed'

// A Fetch request with the upgrade's address and headers, as Hocuspocus reads them.
const requestOf = (request: FastifyRequest): Request => {
  const headers = new Headers()
  for (const [name, value] of Object.entries(request.headers)) {
    if (typeof value === 'string') headers.set(name, value)
  }
  return new Request(new URL(request.url, 'http://localhost'), { headers })
}

const bytesOf = (data: unknown): Uint8Array =>
  Array.isArray(data)
    ? new Uint8Array(Buffer.concat(data.filter((part) => Buffer.isBuffer(part))))
    : data instanceof ArrayBuffer
      ? new Uint8Array(data)
      : Buffer.isBuffer(data)
        ? new Uint8Array(data)
        : new Uint8Array()

// A change from outside a git collection's files merged into a document, open or stored (FR-C-06): the merged
// document and its overlaps.
export type MergeInto = (
  documentId: string,
  base: JSONContent,
  theirs: JSONContent,
) => Promise<{ readonly document: JSONContent; readonly overlaps: readonly Overlap[] }>

// A version's content restored as the document's, by a member, from that version, committed with a subject.
export type Restore = (
  documentId: string,
  content: JSONContent,
  member: string,
  restoredFrom: string,
  subject: string,
) => Promise<void>

// A change an agent makes to a document (FR-G-07): made from the document as it is now, in its profile; it throws to
// refuse.
export type AgentChange = (
  documentId: string,
  change: (content: JSONContent, profile: Profile) => JSONContent,
  author: Author,
) => Promise<void>

// How long an agent is shown present in a document after it changed it (FR-C-04).
const agentPresence = 10_000

export const registerRealtime = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  config: Pick<Config, 'collabRate' | 'versionMinutes' | 'collabDebounce'>,
  now: () => Date,
  git: GitDocuments,
  // A version recorded while the document was edited, told to whoever follows it (FR-E-07).
  onVersion: (documentId: string, authors: readonly string[]) => Promise<void>,
): {
  readonly live: LiveContent
  readonly mergeInto: MergeInto
  readonly versionNow: (documentId: string, member: string) => Promise<void>
  readonly restore: Restore
  readonly change: AgentChange
  // A short message to every page open on a document (decision-26 point 5).
  readonly tell: (documentId: string, message: Readonly<Record<string, unknown>>) => void
} => {
  // ponytail: tickets in this process's memory; in the database when NFR-004 needs a second process.
  const tickets = new Map<string, { member: Member; documentId: string; until: number }>()

  // Per document open here: since when it is edited without a version, and every member who changed it
  // since, in the order of their first change (FR-D-01, FR-D-02).
  const since = new Map<string, number>()
  const authors = new Map<string, string[]>()
  const interval = config.versionMinutes * 60_000
  const changedBy = (documentName: string, member: string) => {
    const list = authors.get(documentName) ?? []
    if (!list.includes(member)) list.push(member)
    authors.set(documentName, list)
    if (!since.has(documentName)) since.set(documentName, now().getTime())
  }
  // The profile of each document open here, gone with it: a git collection's, or the full one (FR-C-01).
  const profiles = new WeakMap<Y.Doc, Profile>()
  const profileOf = (document: Y.Doc): Profile => profiles.get(document) ?? fullProfile
  // The profile of a document not open here: the git one when its file is in a repository (`parts.ts`).
  const profileFor = async (documentId: string): Promise<Profile> =>
    (await inGit(db, documentId)) ? gitProfile : fullProfile
  const versioned = async (document: Y.Doc, documentName: string, by: readonly Author[]) => {
    const content = fromYDoc(document, profileOf(document))
    const recorded = await recordVersion(db, documentName, content, by, now().toISOString())
    const members = by.map(memberOf)
    if (recorded && profileOf(document) === gitProfile) git.version(documentName, content, members)
    if (recorded) await onVersion(documentName, members)
    return recorded
  }

  // The Yjs state stored, and the editor's JSON and its markdown made from it.
  const store = async (document: Y.Doc, documentName: string, profile: Profile) => {
    const content = fromYDoc(document, profile)
    const at = now().toISOString()
    await db.transaction().execute(async (trx) => {
      await trx
        .insertInto('yjs_state')
        .values({
          document_id: documentName,
          state: Buffer.from(Y.encodeStateAsUpdate(document)),
          updated_at: at,
        })
        .onConflict((conflict) =>
          conflict.column('document_id').doUpdateSet({
            state: (row) => row.ref('excluded.state'),
            updated_at: (row) => row.ref('excluded.updated_at'),
          }),
        )
        .execute()
      await trx
        .updateTable('documents')
        .set({
          content: JSON.stringify(content),
          body: toMarkdown(content, profile),
          updated_at: at,
        })
        .where('id', '=', documentName)
        .execute()
      await referTo(trx, documentName, attachmentsIn(content))
    })
    return content
  }

  const hocuspocus = new Hocuspocus({
    quiet: true,
    debounce: config.collabDebounce,
    maxDebounce: config.collabDebounce * 5,

    // The last participant gone: a version if anything changed since the one before (FR-D-02).
    beforeUnloadDocument: async ({ document, documentName }) => {
      const by = authors.get(documentName) ?? []
      since.delete(documentName)
      authors.delete(documentName)
      await versioned(document, documentName, by)
    },

    onAuthenticate: async ({ token, documentName, connectionConfig }) => {
      const ticket = tickets.get(token)
      tickets.delete(token)
      if (
        ticket === undefined ||
        ticket.documentId !== documentName ||
        ticket.until < now().getTime()
      ) {
        throw new Error('ticket refused')
      }
      const found = await documentAt(db, ticket.member, documentName)
      if (found === undefined) throw new Error('no such document')
      connectionConfig.readOnly = !mayWrite(found)
      return { member: ticket.member } satisfies Context
    },

    // Every change, checked against the right at that moment (FR-C-12, decision-21 point 5).
    beforeHandleMessage: async ({ connection, context, documentName }) => {
      if (connection.readOnly) return
      if (!isContext(context)) throw new Error('no member')
      const found = await documentAt(db, context.member, documentName)
      if (found === undefined) throw new Error('no longer readable')
      if (!mayWrite(found)) {
        connection.readOnly = true
        connection.sendStateless(JSON.stringify({ type: 'read-only' }))
      }
    },

    // Who is here, by their identifier and name as the system knows them and never as an agent, whatever the client claims
    // (FR-C-04, decision-21 point 5); agents arrive with S8.
    beforeHandleAwareness: async ({ context, states }) => {
      if (!isContext(context)) return
      const known = await db
        .selectFrom('members')
        .select('display_name')
        .where('id', '=', context.member.id)
        .executeTakeFirst()
      for (const state of states.values()) {
        const claimed: unknown = state['user']
        const color: unknown =
          typeof claimed === 'object' && claimed !== null
            ? Reflect.get(claimed, 'color')
            : undefined
        state['user'] = {
          // Their card is opened from their face (FR-E-15).
          id: context.member.id,
          name: known?.display_name ?? context.member.name,
          color: typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color) ? color : '#2450d8',
          agent: false,
        }
      }
    },

    onLoadDocument: async ({ document, documentName }) => {
      const row = await db
        .selectFrom('documents')
        .select('body')
        .where('id', '=', documentName)
        .executeTakeFirst()
      const profile = await profileFor(documentName)
      profiles.set(document, profile)
      const stored = await db
        .selectFrom('yjs_state')
        .select('state')
        .where('document_id', '=', documentName)
        .executeTakeFirst()
      // Each change from here on, by the member whose connection sent it (FR-D-01).
      document.on('update', (...args: readonly unknown[]) => {
        const [, origin] = args
        if (!isTransactionOrigin(origin) || origin.source !== 'connection') return
        const context: unknown = origin.connection.context
        if (isContext(context)) changedBy(documentName, context.member.id)
      })
      if (stored !== undefined) {
        Y.applyUpdate(document, new Uint8Array(stored.state))
        return document
      }
      // A git document from its file (decision-25 point 5).
      const file = profile === 'git' ? await git.fromFile(documentName) : undefined
      if (file !== undefined) {
        Y.applyUpdate(document, Y.encodeStateAsUpdate(toYDoc(file, profile)))
        return document
      }
      // A document from before real time: its state built from its markdown.
      if (row !== undefined && row.body !== '') {
        Y.applyUpdate(
          document,
          Y.encodeStateAsUpdate(toYDoc(fromMarkdown(row.body, profile), profile)),
        )
      }
      return document
    },

    onStoreDocument: async ({ document, documentName }) => {
      const content = await store(document, documentName, profileOf(document))
      // Each client told how far its changes are stored, so that "Saved" means stored (AC-C-09-2).
      document.broadcastStateless(
        JSON.stringify({
          type: 'stored',
          clocks: Object.fromEntries(Y.decodeStateVector(Y.encodeStateVector(document))),
        }),
      )
      // While it is edited, a version once the interval has passed since the last (FR-D-02).
      const started = since.get(documentName)
      if (started !== undefined && now().getTime() - started >= interval) {
        const by = authors.get(documentName) ?? []
        if (await versioned(document, documentName, by)) {
          authors.delete(documentName)
          since.set(documentName, now().getTime())
        }
      }
      return content
    },
  })

  // A document not open here, as its stored state; or, with none kept, made from its JSON or markdown.
  const storedState = async (documentId: string, profile: Profile): Promise<Y.Doc> => {
    const stored = await db
      .selectFrom('yjs_state')
      .select('state')
      .where('document_id', '=', documentId)
      .executeTakeFirst()
    const state = new Y.Doc()
    profiles.set(state, profile)
    if (stored !== undefined) {
      Y.applyUpdate(state, new Uint8Array(stored.state))
      return state
    }
    const row = await db
      .selectFrom('documents')
      .select(['id', 'content', 'body'])
      .where('id', '=', documentId)
      .executeTakeFirstOrThrow()
    Y.applyUpdate(
      state,
      Y.encodeStateAsUpdate(
        toYDoc(
          contentOf(row, () => undefined),
          profile,
        ),
      ),
    )
    return state
  }

  // Merged into the document open here, as one change everyone sees, who are told when words overlapped; or
  // into its stored state (decision-25 point 10).
  const mergeInto: MergeInto = async (documentId, base, theirs) => {
    const open = hocuspocus.documents.get(documentId)
    if (open !== undefined) {
      const merged = mergeDocuments(base, fromYDoc(open, gitProfile), theirs, gitProfile)
      applyMerged(open, merged.document, gitProfile)
      open.broadcastStateless(
        JSON.stringify({ type: 'outside-change', overlaps: merged.overlaps.length }),
      )
      return merged
    }
    const state = await storedState(documentId, gitProfile)
    const merged = mergeDocuments(base, fromYDoc(state, gitProfile), theirs, gitProfile)
    applyMerged(state, merged.document, gitProfile)
    await store(state, documentId, gitProfile)
    return merged
  }

  app.post(
    '/api/documents/:id/collab',
    {
      schema: {
        params: byId,
        response: {
          200: z.object({ token: z.string(), readOnly: z.boolean() }),
          default: errorResponse,
        },
      },
      config: { rateLimit: { max: config.collabRate, timeWindow: 60_000 } },
    },
    async (request, _reply) => {
      const member = await authenticate(request)
      const found = await documentAt(db, member, request.params.id)
      if (found === undefined) throw httpError(404, 'no such document')
      // A git document opened: what changed outside brought in first (decision-25 point 9).
      await git.bringIn(request.params.id, member)
      const token = randomBytes(24).toString('base64url')
      tickets.set(token, {
        member,
        documentId: request.params.id,
        until: now().getTime() + ticketLife,
      })
      return { token, readOnly: !mayWrite(found) }
    },
  )

  // Message handlers attached at once, or messages arriving meanwhile are lost (@fastify/websocket).
  app.get(
    '/api/collab',
    {
      websocket: true,
      schema: { response: { 200: z.unknown().describe('A WebSocket'), default: errorResponse } },
    },
    (socket: WebSocket, request: FastifyRequest) => {
      const connection = hocuspocus.handleConnection(socket, requestOf(request))
      socket.on('message', (data: unknown) => {
        connection.handleMessage(bytesOf(data))
      })
      socket.on('close', (code: number, reason: Buffer) => {
        connection.handleClose({ code, reason: reason.toString() })
      })
    },
  )

  // Every open connection checked again against its member's rights now, emergency access read afresh: closed once
  // they may no longer read the document, read-only and told once they may no longer change it (FR-A-20,
  // FR-B-17, task-114), or kept to reading by a lock (FR-C-16), or once they have no session left (FR-A-21). Run at each store's interval, so a right lost by any route, or by time running out, is
  // lost within seconds while the document stays open.
  // ponytail: one query per open connection each interval; per-collection events if many connections stay open.
  const recheck = async (): Promise<void> => {
    // A lock past its time ends here, so that every route finds it gone (FR-C-16).
    await endExpiredLocks(db, now)
    for (const [documentName, document] of hocuspocus.documents) {
      for (const connection of document.getConnections()) {
        const context: unknown = connection.context
        if (!isContext(context)) continue
        const member = context.member.isAdmin
          ? { ...context.member, emergency: await emergencyOf(db, context.member.id, now) }
          : context.member
        // A member with no session left, signed out everywhere or disabled, reads nothing more (FR-A-21).
        const session = await db
          .selectFrom('sessions')
          .select('member_id')
          .where('member_id', '=', member.id)
          .where('expires_at', '>', now().toISOString())
          .executeTakeFirst()
        const found = session === undefined ? undefined : await documentAt(db, member, documentName)
        if (found !== undefined && (connection.readOnly || mayWrite(found))) continue
        // The client stops taking typing, as for a lost edit right (FR-C-12), before it is let go.
        connection.readOnly = true
        connection.sendStateless(JSON.stringify({ type: 'read-only' }))
        if (found === undefined) connection.close()
      }
    }
  }
  const rechecking = setInterval(() => {
    recheck().catch((error: unknown) => {
      app.log.error(error, 'rights not checked again')
    })
  }, config.collabDebounce)
  rechecking.unref()

  // An orderly stop (NFR-030, AC-NFR-030-2): every connection closed, so that each open document is stored, its
  // version recorded and it is unloaded as when its last participant leaves; then the commits queued finish.
  app.addHook('onClose', async () => {
    clearInterval(rechecking)
    hocuspocus.closeConnections()
    const until = Date.now() + 8000
    while (hocuspocus.documents.size > 0 && Date.now() < until)
      await new Promise((resolve) => {
        setTimeout(resolve, 20)
      })
    hocuspocus.flushPendingStores()
    await git.drain()
  })

  // A document open here, as it is now: newer than its stored copy until the next store.
  return {
    live: (documentId) => {
      const open = hocuspocus.documents.get(documentId)
      return open === undefined ? undefined : fromYDoc(open, profileOf(open))
    },
    mergeInto,
    tell: (documentId, message) => {
      hocuspocus.documents.get(documentId)?.broadcastStateless(JSON.stringify(message))
    },
    // A version's content made the document's (FR-D-05, AC-D-05-1): what was typed since the last version kept
    // as one first; the restore recorded as a new version by the member, with its audit entry, before the
    // document changes (FR-D-09); then applied as one change everyone sees, or to the stored state; in a git
    // collection, committed with its own subject.
    restore: async (
      documentId: string,
      content: JSONContent,
      member: string,
      restoredFrom: string,
      subject: string,
    ) => {
      const open = hocuspocus.documents.get(documentId)
      if (
        open !== undefined &&
        (await versioned(open, documentId, authors.get(documentId) ?? []))
      ) {
        authors.delete(documentId)
        since.delete(documentId)
      }
      const profile = open === undefined ? await profileFor(documentId) : profileOf(open)
      await withAudit(
        db,
        async (trx) =>
          insertVersion(
            trx,
            documentId,
            content,
            [member],
            now().toISOString(),
            undefined,
            restoredFrom,
          ),
        () => ({
          actor: { member },
          action: 'version.restore',
          target: { kind: 'document', id: documentId },
          outcome: 'done' as const,
        }),
        now,
      )
      if (open !== undefined) applyMerged(open, content, profile)
      else {
        const state = await storedState(documentId, profile)
        applyMerged(state, content, profile)
        await store(state, documentId, profile)
      }
      if (profile === gitProfile) git.version(documentId, content, [member], subject)
    },
    // An agent's change (FR-G-07, FR-G-09): what was typed since the last version kept as one first; the change made
    // from the document as it is now and applied as one change everyone sees, merging with what is typed meanwhile,
    // or to the stored state; then a version of it by the agent, shown present meanwhile (FR-C-04).
    change: async (documentId, change, author) => {
      const open = hocuspocus.documents.get(documentId)
      if (
        open !== undefined &&
        (await versioned(open, documentId, authors.get(documentId) ?? []))
      ) {
        authors.delete(documentId)
        since.delete(documentId)
      }
      const profile = open === undefined ? await profileFor(documentId) : profileOf(open)
      const state = open ?? (await storedState(documentId, profile))
      const content = change(fromYDoc(state, profile), profile)
      const agent = typeof author === 'string' ? undefined : author
      if (agent !== undefined)
        open?.awareness.setLocalState({
          user: { id: agent.member, name: agent.agent, color: '#2450d8', agent: true },
        })
      applyMerged(state, content, profile)
      if (open === undefined) await store(state, documentId, profile)
      await versioned(state, documentId, [author])
      if (open !== undefined && agent !== undefined)
        setTimeout(() => {
          open.awareness.setLocalState(null)
        }, agentPresence).unref()
    },
    // A version now of a document open here, by its authors since the last and the member (an overlap
    // resolved, decision-25 point 11).
    versionNow: async (documentId: string, member: string) => {
      const open = hocuspocus.documents.get(documentId)
      if (open === undefined) return
      const by = [...new Set([...(authors.get(documentId) ?? []), member])]
      if (await versioned(open, documentId, by)) {
        authors.delete(documentId)
        since.delete(documentId)
      }
    },
  }
}
