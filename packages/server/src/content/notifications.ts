// Notifications and subscriptions (components.md `together`; FR-E-06 to FR-E-11): one writer, which works out
// who is told (a member mentioned, every member of a group mentioned as known from their last sign-in, those
// who commented on the document, its followers), drops whoever acted and whoever may not read the document when
// it is sent, keeps the latest 200 per member, and hands each one to its channels: the system's list first,
// any other after it, so that who is told never depends on how (CON-012).
import { randomUUID } from 'node:crypto'
import { mentionedGroup } from '@homelab/editor-schema/mention'
import {
  notificationKind,
  notificationList,
  subscription,
  type Notification,
  type NotificationKind,
} from '@homelab/contract/notifications'
import { documentContent } from '@homelab/contract/document-content'
import { errorResponse } from '@homelab/contract/errors'
import type { FastifyRequest } from 'fastify'
import { sql, type Kysely } from 'kysely'
import { z } from 'zod'
import { documentAt } from '../access/places.ts'
import { httpError, type App } from '../app.ts'
import { storedGroups, type Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'

// A notification as a channel receives it: to whom, and what the system lists.
export interface Delivered {
  readonly memberId: string
  readonly notification: Notification
}

// Any way of telling a member besides the system's list (FR-E-11): none yet.
export type Channel = (delivered: Delivered) => void | Promise<void>

export interface Notifier {
  // The one writer, for the modules that work out their own recipients (access and sharing requests).
  readonly send: (
    kind: NotificationKind,
    about: Target,
    actor: string | null,
    text: string | null,
    recipients: readonly string[],
  ) => Promise<void>
  // A comment posted on a document: its mentions, and those who commented on it before.
  readonly commented: (documentId: string, actor: string, text: string) => Promise<void>
  // A version recorded: the mentions it added, and the document's followers.
  readonly versioned: (documentId: string, authors: readonly string[]) => Promise<void>
}

// What a notification is about, by its identifier.
export interface Target {
  readonly kind: 'document' | 'collection' | 'member'
  readonly id: string
}

const kept = 200
const textLimit = 200
const byId = z.object({ id: z.string() })
const mentionLink = /\[@([^\]\n]+)\]\(mention:([^)\s]+)\)/g

// The identifiers a comment's text mentions, and the text as it reads, its mentions by name.
const commentMentions = (text: string): { ids: string[]; plain: string } => ({
  ids: [...text.matchAll(mentionLink)].map((found) => decodeURIComponent(found[2] ?? '')),
  plain: text.replaceAll(mentionLink, (_link, label: string) => `@${label}`),
})

const fieldOf = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined

// The identifiers a document's content mentions.
const documentMentions = (node: unknown): string[] => {
  const id = fieldOf(fieldOf(node, 'attrs'), 'id')
  const own = fieldOf(node, 'type') === 'mention' && typeof id === 'string' && id !== '' ? [id] : []
  const children = fieldOf(node, 'content')
  return [...own, ...(Array.isArray(children) ? children.flatMap(documentMentions) : [])]
}

const contentOf = (json: string | undefined): unknown =>
  json === undefined ? undefined : documentContent.parse(JSON.parse(json))

export const registerNotifications = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  adminGroup: string,
  now: () => Date,
  channels: readonly Channel[],
): Notifier => {
  // Members, and every member of a group, as they last signed in (FR-E-06).
  const membersOf = async (ids: readonly string[]): Promise<string[]> => {
    const groups = ids.flatMap((id) => {
      const group = mentionedGroup(id)
      return group === undefined ? [] : [group]
    })
    const inGroups =
      groups.length === 0
        ? []
        : (
            await sql<{
              id: string
            }>`select distinct members.id as id from members, json_each(members.groups)
              where json_each.value in (${sql.join(groups)})`.execute(db)
          ).rows.map((row) => row.id)
    return [...new Set([...ids.filter((id) => mentionedGroup(id) === undefined), ...inGroups])]
  }

  // The one writer: each recipient once, never the actor; about a document, only if they may read it now
  // (FR-E-08); about a collection, to whom the module chose (a request's answerers, its owner).
  const send = async (
    kind: NotificationKind,
    about: Target,
    actor: string | null,
    text: string | null,
    recipients: readonly string[],
  ): Promise<void> => {
    const document =
      about.kind === 'document'
        ? await db
            .selectFrom('documents')
            .select('title')
            .where('id', '=', about.id)
            .executeTakeFirst()
        : about.kind === 'collection'
          ? await db
              .selectFrom('collections')
              .select('name as title')
              .where('id', '=', about.id)
              .executeTakeFirst()
          : await db
              .selectFrom('members')
              .select('display_name as title')
              .where('id', '=', about.id)
              .executeTakeFirst()
    const by =
      actor === null
        ? undefined
        : await db
            .selectFrom('members')
            .select(['id', 'display_name'])
            .where('id', '=', actor)
            .executeTakeFirst()
    if (document === undefined) return
    for (const memberId of new Set(recipients)) {
      if (memberId === actor) continue
      const member = await db
        .selectFrom('members')
        .select(['id', 'groups'])
        .where('id', '=', memberId)
        .executeTakeFirst()
      if (member === undefined) continue
      const groups = storedGroups(member.groups)
      const who = { id: member.id, groups, isAdmin: groups.includes(adminGroup) }
      if (about.kind === 'document' && (await documentAt(db, who, about.id)) === undefined) continue
      const notification: Notification = {
        id: randomUUID(),
        kind,
        about: { kind: about.kind, id: about.id, title: document.title },
        actor: by === undefined ? null : { id: by.id, name: by.display_name },
        text: text === null ? null : text.slice(0, textLimit),
        createdAt: now().toISOString(),
        read: false,
      }
      await db.transaction().execute(async (trx) => {
        await trx
          .insertInto('notifications')
          .values({
            id: notification.id,
            member_id: member.id,
            kind,
            document_id: about.kind === 'document' ? about.id : null,
            collection_id: about.kind === 'collection' ? about.id : null,
            about_member: about.kind === 'member' ? about.id : null,
            title: document.title,
            actor_member: by?.id ?? null,
            text: notification.text,
            created_at: notification.createdAt,
            read_at: null,
          })
          .execute()
        await sql`delete from notifications where member_id = ${member.id} and id not in
          (select id from notifications where member_id = ${member.id}
            order by created_at desc, rowid desc limit ${kept})`.execute(trx)
      })
      for (const channel of channels) await channel({ memberId: member.id, notification })
    }
  }

  const notifier: Notifier = {
    send,
    commented: async (documentId, actor, text) => {
      const { ids, plain } = commentMentions(text)
      const mentioned = await membersOf(ids)
      await send('mention', { kind: 'document', id: documentId }, actor, plain, mentioned)
      const commenters = await db
        .selectFrom('comments')
        .innerJoin('comment_threads', 'comment_threads.id', 'comments.thread_id')
        .select('comments.author_member')
        .distinct()
        .where('comment_threads.document_id', '=', documentId)
        .execute()
      await send(
        'comment',
        { kind: 'document', id: documentId },
        actor,
        plain,
        commenters.map((row) => row.author_member).filter((id) => !mentioned.includes(id)),
      )
    },
    // ponytail: told from the versions made while editing; a restore's and an outside change's versions tell
    // no follower yet, add them where those versions are written if members ask.
    versioned: async (documentId, authors) => {
      const [latest, previous] = await db
        .selectFrom('versions')
        .select('content')
        .where('document_id', '=', documentId)
        .orderBy('created_at', 'desc')
        .orderBy(sql`rowid`, 'desc')
        .limit(2)
        .execute()
      const before = new Set(documentMentions(contentOf(previous?.content)))
      const added = documentMentions(contentOf(latest?.content)).filter((id) => !before.has(id))
      const actor = authors[0] ?? null
      const mentioned = (await membersOf(added)).filter((id) => !authors.includes(id))
      await send('mention', { kind: 'document', id: documentId }, actor, null, mentioned)
      const followers = await db
        .selectFrom('subscriptions')
        .select('member_id')
        .where('document_id', '=', documentId)
        .execute()
      await send(
        'version',
        { kind: 'document', id: documentId },
        actor,
        null,
        followers
          .map((row) => row.member_id)
          .filter((id) => !authors.includes(id) && !mentioned.includes(id)),
      )
    },
  }

  // The member's own, newest first, with how many are unread (FR-E-09).
  app.get(
    '/api/notifications',
    { schema: { response: { 200: notificationList, default: errorResponse } } },
    async (request, _reply) => {
      const member = await authenticate(request)
      const rows = await db
        .selectFrom('notifications')
        .leftJoin('members', 'members.id', 'notifications.actor_member')
        .select([
          'notifications.id',
          'notifications.kind',
          'notifications.document_id',
          'notifications.collection_id',
          'notifications.about_member',
          'notifications.title',
          'notifications.actor_member',
          'members.display_name',
          'notifications.text',
          'notifications.created_at',
          'notifications.read_at',
        ])
        .where('notifications.member_id', '=', member.id)
        .orderBy('notifications.created_at', 'desc')
        .orderBy(sql`notifications.rowid`, 'desc')
        .limit(kept)
        .execute()
      return {
        notifications: rows.map((row) => ({
          id: row.id,
          kind: notificationKind.parse(row.kind),
          about:
            row.document_id !== null
              ? { kind: 'document' as const, id: row.document_id, title: row.title }
              : row.about_member !== null
                ? { kind: 'member' as const, id: row.about_member, title: row.title }
                : { kind: 'collection' as const, id: row.collection_id ?? '', title: row.title },
          actor:
            row.actor_member === null
              ? null
              : { id: row.actor_member, name: row.display_name ?? '' },
          text: row.text,
          createdAt: row.created_at,
          read: row.read_at !== null,
        })),
        unread: rows.filter((row) => row.read_at === null).length,
      }
    },
  )

  app.put(
    '/api/notifications/read',
    { schema: { response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      await db
        .updateTable('notifications')
        .set({ read_at: now().toISOString() })
        .where('member_id', '=', member.id)
        .where('read_at', 'is', null)
        .execute()
      return reply.code(204).send(null)
    },
  )

  app.put(
    '/api/notifications/:id/read',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      const done = await db
        .updateTable('notifications')
        .set({ read_at: now().toISOString() })
        .where('id', '=', request.params.id)
        .where('member_id', '=', member.id)
        .executeTakeFirst()
      if (done.numUpdatedRows === 0n) throw httpError(404, 'no such notification')
      return reply.code(204).send(null)
    },
  )

  // Following a document one may read (FR-E-10); any other is answered as not there (FR-A-11).
  const readable = async (request: FastifyRequest, documentId: string): Promise<Member> => {
    const member = await authenticate(request)
    if ((await documentAt(db, member, documentId)) === undefined)
      throw httpError(404, 'no such document')
    return member
  }

  app.get(
    '/api/documents/:id/subscription',
    { schema: { params: byId, response: { 200: subscription, default: errorResponse } } },
    async (request, _reply) => {
      const member = await readable(request, request.params.id)
      const found = await db
        .selectFrom('subscriptions')
        .select('member_id')
        .where('member_id', '=', member.id)
        .where('document_id', '=', request.params.id)
        .executeTakeFirst()
      return { subscribed: found !== undefined }
    },
  )

  app.put(
    '/api/documents/:id/subscription',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await readable(request, request.params.id)
      await db
        .insertInto('subscriptions')
        .values({
          member_id: member.id,
          document_id: request.params.id,
          created_at: now().toISOString(),
        })
        .onConflict((conflict) => conflict.doNothing())
        .execute()
      return reply.code(204).send(null)
    },
  )

  app.delete(
    '/api/documents/:id/subscription',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await readable(request, request.params.id)
      await db
        .deleteFrom('subscriptions')
        .where('member_id', '=', member.id)
        .where('document_id', '=', request.params.id)
        .execute()
      return reply.code(204).send(null)
    },
  )

  return notifier
}
