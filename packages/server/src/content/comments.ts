// A document's comments (components.md `content`; FR-E-01 to FR-E-03, FR-E-16; decision-26): whoever may read a
// document comments on a passage or on it whole, replies, reacts from a fixed set and resolves a thread; a
// comment's author or an administrator deletes it, a thread's first author or an administrator the whole thread.
// Kept beside the document, never in its text: a passage is two Yjs relative positions the browser made, kept
// as given. After every change the pages open on the document are told, and read the comments again.
import { randomUUID } from 'node:crypto'
import {
  newReply,
  newThread,
  reactionKind,
  resolution,
  thread as threadView,
  threadList,
  type Passage,
  type Thread,
} from '@homelab/contract/comments'
import { errorResponse } from '@homelab/contract/errors'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import { z } from 'zod'
import { documentAt } from '../access/places.ts'
import { httpError, type App } from '../app.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'
import type { Notifier } from './notifications.ts'

const byId = z.object({ id: z.string() })
const byReaction = z.object({ id: z.string(), kind: reactionKind })

// Tells the pages open on a document that its comments changed (decision-26 point 5).
export type CommentsChanged = (documentId: string) => void

// A document's threads, oldest first, each with its comments and their reactions in the fixed order.
const threadsOf = async (db: Kysely<DB>, documentId: string): Promise<Thread[]> => {
  const threads = await db
    .selectFrom('comment_threads')
    .leftJoin('members', 'members.id', 'comment_threads.resolved_by')
    .select([
      'comment_threads.id',
      'comment_threads.passage_start',
      'comment_threads.passage_end',
      'comment_threads.quote',
      'comment_threads.resolved_by',
      'comment_threads.resolved_at',
      'members.display_name',
    ])
    .where('comment_threads.document_id', '=', documentId)
    .orderBy('comment_threads.created_at')
    .orderBy('comment_threads.id')
    .execute()
  const ids = [...threads.map((thread) => thread.id), '']
  const comments = await db
    .selectFrom('comments')
    .innerJoin('members', 'members.id', 'comments.author_member')
    .select([
      'comments.id',
      'comments.thread_id',
      'comments.author_member',
      'comments.author_agent',
      'members.display_name',
      'comments.text',
      'comments.created_at',
    ])
    .where('comments.thread_id', 'in', ids)
    .orderBy('comments.created_at')
    .orderBy('comments.id')
    .execute()
  const reactions = await db
    .selectFrom('comment_reactions')
    .innerJoin('members', 'members.id', 'comment_reactions.member_id')
    .select([
      'comment_reactions.comment_id',
      'comment_reactions.kind',
      'comment_reactions.member_id',
      'members.display_name',
    ])
    .where('comment_reactions.comment_id', 'in', [...comments.map((each) => each.id), ''])
    .orderBy('comment_reactions.created_at')
    .execute()
  return threads.map((thread) => ({
    id: thread.id,
    passage:
      thread.passage_start === null || thread.passage_end === null
        ? null
        : { start: thread.passage_start, end: thread.passage_end, quote: thread.quote ?? '' },
    resolved:
      thread.resolved_by === null || thread.resolved_at === null
        ? null
        : {
            by: { id: thread.resolved_by, name: thread.display_name ?? '' },
            at: thread.resolved_at,
          },
    comments: comments
      .filter((each) => each.thread_id === thread.id)
      .map((each) => ({
        id: each.id,
        author: { id: each.author_member, name: each.display_name },
        agent: each.author_agent,
        text: each.text,
        createdAt: each.created_at,
        reactions: reactionKind.options.flatMap((kind) => {
          const by = reactions
            .filter((reaction) => reaction.comment_id === each.id && reaction.kind === kind)
            .map((reaction) => ({ id: reaction.member_id, name: reaction.display_name }))
          return by.length === 0 ? [] : [{ kind, by }]
        }),
      })),
  }))
}

// A comment written: the first of a thread of its own, on a passage or on the document whole, or a reply in a
// thread; by a member, maybe through an agent (FR-G-09). Its thread's identifier.
export const writeComment = async (
  db: Kysely<DB>,
  comment: {
    readonly documentId: string
    readonly thread?: string | undefined
    readonly passage?: Passage | undefined
    readonly member: string
    readonly agent?: string | undefined
    readonly text: string
    readonly at: string
  },
): Promise<string> => {
  const thread = comment.thread ?? randomUUID()
  await db.transaction().execute(async (trx) => {
    if (comment.thread === undefined)
      await trx
        .insertInto('comment_threads')
        .values({
          id: thread,
          document_id: comment.documentId,
          passage_start: comment.passage?.start ?? null,
          passage_end: comment.passage?.end ?? null,
          quote: comment.passage?.quote ?? null,
          resolved_by: null,
          resolved_at: null,
          created_at: comment.at,
        })
        .execute()
    await trx
      .insertInto('comments')
      .values({
        id: comment.thread === undefined ? thread : randomUUID(),
        thread_id: thread,
        author_member: comment.member,
        author_agent: comment.agent ?? null,
        text: comment.text,
        created_at: comment.at,
      })
      .execute()
  })
  return thread
}

export const registerComments = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  now: () => Date,
  changed: CommentsChanged,
  notifier: Pick<Notifier, 'commented'>,
): void => {
  // The document a member comments on: one they may read, else 404; in the trash, read and not changed.
  const readable = async (member: Readonly<Member>, documentId: string, changing: boolean) => {
    const found = await documentAt(db, member, documentId)
    if (found === undefined) throw httpError(404, 'no such document')
    if (changing && found.located.status === 'trashed')
      throw httpError(403, 'a document in the trash is not commented on')
    return found
  }
  const threadAt = async (member: Readonly<Member>, threadId: string, changing: boolean) => {
    const thread = await db
      .selectFrom('comment_threads')
      .select(['id', 'document_id'])
      .where('id', '=', threadId)
      .executeTakeFirst()
    if (thread === undefined) throw httpError(404, 'no such thread')
    await readable(member, thread.document_id, changing)
    return thread
  }
  const commentAt = async (member: Readonly<Member>, commentId: string) => {
    const row = await db
      .selectFrom('comments')
      .innerJoin('comment_threads', 'comment_threads.id', 'comments.thread_id')
      .select([
        'comments.id',
        'comments.thread_id',
        'comments.author_member',
        'comment_threads.document_id',
      ])
      .where('comments.id', '=', commentId)
      .executeTakeFirst()
    if (row === undefined) throw httpError(404, 'no such comment')
    await readable(member, row.document_id, true)
    return row
  }
  // A thread's comments, oldest first: the first is the thread's own.
  const commentsIn = async (threadId: string) =>
    db
      .selectFrom('comments')
      .select(['id', 'author_member', 'text'])
      .where('thread_id', '=', threadId)
      .orderBy('created_at')
      .orderBy('id')
      .execute()
  const answer = async (documentId: string, threadId: string): Promise<Thread> => {
    changed(documentId)
    const found = (await threadsOf(db, documentId)).find((thread) => thread.id === threadId)
    if (found === undefined) throw httpError(404, 'no such thread')
    return found
  }

  app.get(
    '/api/documents/:id/comments',
    { schema: { params: byId, response: { 200: threadList, default: errorResponse } } },
    async (request, _reply) => {
      const member = await authenticate(request)
      await readable(member, request.params.id, false)
      return { threads: await threadsOf(db, request.params.id) }
    },
  )

  app.post(
    '/api/documents/:id/comments',
    {
      schema: {
        params: byId,
        body: newThread,
        response: { 201: threadView, default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      await readable(member, request.params.id, true)
      const id = await writeComment(db, {
        documentId: request.params.id,
        passage: request.body.passage,
        member: member.id,
        text: request.body.text,
        at: now().toISOString(),
      })
      await notifier.commented(request.params.id, member.id, request.body.text)
      return reply.code(201).send(await answer(request.params.id, id))
    },
  )

  app.post(
    '/api/threads/:id/replies',
    {
      schema: {
        params: byId,
        body: newReply,
        response: { 201: threadView, default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const thread = await threadAt(member, request.params.id, true)
      await writeComment(db, {
        documentId: thread.document_id,
        thread: thread.id,
        member: member.id,
        text: request.body.text,
        at: now().toISOString(),
      })
      await notifier.commented(thread.document_id, member.id, request.body.text)
      return reply.code(201).send(await answer(thread.document_id, thread.id))
    },
  )

  // One comment: its author's or an administrator's (FR-E-03). The first of a thread with replies is kept
  // without its text; a thread left with nothing to show is gone.
  app.delete(
    '/api/comments/:id',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      const row = await commentAt(member, request.params.id)
      if (row.author_member !== member.id && !member.isAdmin)
        throw httpError(403, 'only its author or an administrator deletes a comment')
      const [first, ...replies] = await commentsIn(row.thread_id)
      await db.transaction().execute(async (trx) => {
        if (first?.id === row.id && replies.length > 0)
          await trx.updateTable('comments').set({ text: null }).where('id', '=', row.id).execute()
        else await trx.deleteFrom('comments').where('id', '=', row.id).execute()
        const left = replies.filter((each) => each.id !== row.id)
        if (first?.id === row.id ? replies.length === 0 : first?.text === null && left.length === 0)
          await trx.deleteFrom('comment_threads').where('id', '=', row.thread_id).execute()
      })
      changed(row.document_id)
      return reply.code(204).send(null)
    },
  )

  // A whole thread, its replies included: its first author's or an administrator's (FR-E-03).
  app.delete(
    '/api/threads/:id',
    { schema: { params: byId, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      const thread = await threadAt(member, request.params.id, true)
      const [first] = await commentsIn(thread.id)
      if (first?.author_member !== member.id && !member.isAdmin)
        throw httpError(403, 'only its first author or an administrator deletes a thread')
      await db.deleteFrom('comment_threads').where('id', '=', thread.id).execute()
      changed(thread.document_id)
      return reply.code(204).send(null)
    },
  )

  app.put(
    '/api/comments/:id/reactions/:kind',
    { schema: { params: byReaction, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      const row = await commentAt(member, request.params.id)
      await db
        .insertInto('comment_reactions')
        .values({
          comment_id: row.id,
          member_id: member.id,
          kind: request.params.kind,
          created_at: now().toISOString(),
        })
        .onConflict((conflict) => conflict.doNothing())
        .execute()
      changed(row.document_id)
      return reply.code(204).send(null)
    },
  )

  app.delete(
    '/api/comments/:id/reactions/:kind',
    { schema: { params: byReaction, response: { 204: z.null(), default: errorResponse } } },
    async (request, reply) => {
      const member = await authenticate(request)
      const row = await commentAt(member, request.params.id)
      await db
        .deleteFrom('comment_reactions')
        .where('comment_id', '=', row.id)
        .where('member_id', '=', member.id)
        .where('kind', '=', request.params.kind)
        .execute()
      changed(row.document_id)
      return reply.code(204).send(null)
    },
  )

  // Resolved and reopened by whoever may comment (FR-E-16).
  app.put(
    '/api/threads/:id/resolved',
    {
      schema: {
        params: byId,
        body: resolution,
        response: { 204: z.null(), default: errorResponse },
      },
    },
    async (request, reply) => {
      const member = await authenticate(request)
      const thread = await threadAt(member, request.params.id, true)
      await db
        .updateTable('comment_threads')
        .set(
          request.body.resolved
            ? { resolved_by: member.id, resolved_at: now().toISOString() }
            : { resolved_by: null, resolved_at: null },
        )
        .where('id', '=', thread.id)
        .execute()
      changed(thread.document_id)
      return reply.code(204).send(null)
    },
  )
}
