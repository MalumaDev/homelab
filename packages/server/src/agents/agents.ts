// The agent's operations (components.md `agents`; S8 step 4, FR-G-07, FR-G-09, FR-G-14, FR-G-21, FR-G-22): plain
// functions of a member, maybe acting through an agent, and what they ask, which the HTTP routes below, the MCP
// server and the command-line client all use, so that they answer and refuse alike. A document is read as markdown,
// whole or as its outline and then one section; search answers passages a page at a time. A change replaces one
// passage or one section, merged into the live document as the agent; a comment starts a thread or replies in one.
// What an agent writes mentions no one unless its token allows it.
import {
  agentChange,
  agentComment,
  agentCommented,
  agentComments,
  agentDocument,
  agentRead,
  agentResults,
  agentSearch,
  type OutlineEntry,
} from '@homelab/contract/agents'
import { errorResponse } from '@homelab/contract/errors'
import { fromMarkdown, toMarkdown } from '@homelab/editor-schema/markdown'
import { fullProfile, gitProfile, type Profile } from '@homelab/editor-schema/profiles'
import type { JSONContent } from '@tiptap/core'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import { z } from 'zod'
import { documentAt, lockedOut } from '../access/places.ts'
import { lockedError } from '../content/locks.ts'
import { httpError, type App } from '../app.ts'
import { writeComment, type CommentsChanged } from '../content/comments.ts'
import { contentOf } from '../content/document-content.ts'
import type { Notifier } from '../content/notifications.ts'
import { inGit } from '../git/parts.ts'
import type { Member } from '../identity/identity.ts'
import type { AgentChange, LiveContent } from '../realtime/realtime.ts'
import { findDocuments } from '../search/search.ts'
import type { DB } from '../storage/database-types.ts'

// Longer than this, a document is answered with its outline (FR-G-07).
const longest = 100_000

const textOf = (node: JSONContent): string =>
  node.text ?? (node.content ?? []).map((each) => textOf(each)).join('')

// A heading's section identifier: its words, lower case, joined by hyphens; a second heading of the same words
// gets `-2`, and so on. Stable while the heading's words and those before it of the same words stay.
const slugOf = (title: string): string =>
  title
    .normalize('NFKD')
    .replaceAll(/\p{M}/gu, '')
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}]+/gu, '-')
    .replaceAll(/^-|-$/g, '') || 'section'

interface Heading extends OutlineEntry {
  // Where it is among the document's top-level blocks.
  readonly at: number
}

// The document's headings with words, in order, each with its section's identifier.
export const outlineOf = (content: JSONContent): Heading[] => {
  const seen = new Map<string, number>()
  return (content.content ?? []).flatMap((node, at) => {
    const title = textOf(node).trim()
    const level: unknown = node.attrs?.['level']
    if (node.type !== 'heading' || title === '' || typeof level !== 'number') return []
    const slug = slugOf(title)
    const count = (seen.get(slug) ?? 0) + 1
    seen.set(slug, count)
    return [{ id: count === 1 ? slug : `${slug}-${String(count)}`, level, title, at }]
  })
}

// Where a section's blocks are among the document's: its heading and all after it, up to the next heading of its
// level or above.
const sectionAt = (
  content: JSONContent,
  outline: readonly Heading[],
  id: string,
): { readonly start: number; readonly end: number } | undefined => {
  const index = outline.findIndex((each) => each.id === id)
  const heading = outline[index]
  if (heading === undefined) return undefined
  const end = outline.slice(index + 1).find((each) => each.level <= heading.level)?.at
  return { start: heading.at, end: end ?? (content.content ?? []).length }
}

// A section's blocks.
export const sectionOf = (
  content: JSONContent,
  outline: readonly Heading[],
  id: string,
): JSONContent[] | undefined => {
  const at = sectionAt(content, outline, id)
  return at === undefined ? undefined : (content.content ?? []).slice(at.start, at.end)
}

const entries = (outline: readonly Heading[]): OutlineEntry[] =>
  outline.map(({ id, level, title }) => ({ id, level, title }))

// A document the member may read, as an agent reads it.
export const readDocument = async (
  db: Kysely<DB>,
  live: LiveContent,
  member: Member,
  id: string,
  asked: z.infer<typeof agentRead>,
): Promise<z.infer<typeof agentDocument>> => {
  const found = await documentAt(db, member, id)
  if (found === undefined) throw httpError(404, 'no such document')
  const row = await db
    .selectFrom('documents')
    .select(['title', 'content', 'body'])
    .where('id', '=', id)
    .executeTakeFirstOrThrow()
  const content = contentOf({ ...row, id }, live)
  const profile = (await inGit(db, id)) ? gitProfile : fullProfile
  const outline = outlineOf(content)
  const writes = member.agent?.writes ?? true
  const notTrashed = found.located.status !== 'trashed'
  const answer = {
    id,
    title: row.title,
    mayChange: writes && notTrashed && found.rights.edit,
    mayComment: writes && notTrashed,
    markdown: null,
    outline: entries(outline),
    note: null,
  }
  if (asked.outline === 'true') return answer
  if (asked.section !== undefined) {
    const blocks = sectionOf(content, outline, asked.section)
    return blocks === undefined
      ? {
          ...answer,
          note: `No section "${asked.section}" now: the outline is the document's as it is now.`,
        }
      : {
          ...answer,
          markdown: toMarkdown({ type: 'doc', content: blocks }, profile).trim(),
          outline: null,
        }
  }
  const markdown = toMarkdown(content, profile).trim()
  return markdown.length > longest
    ? {
        ...answer,
        note: 'Longer than 100,000 characters: its outline instead; read one section at a time.',
      }
    : { ...answer, markdown, outline: null }
}

// The documents holding the words, a passage of each, a page at a time.
export const searchPassages = async (
  db: Kysely<DB>,
  member: Member,
  asked: z.infer<typeof agentSearch>,
): Promise<z.infer<typeof agentResults>> => {
  const found = await findDocuments(
    db,
    member,
    { words: asked.words },
    asked.from + asked.limit + 1,
  )
  return {
    results: found.slice(asked.from, asked.from + asked.limit).map((each) => ({
      id: each.id,
      title: each.title,
      collection: each.collection.name,
      passage: each.passage.map((piece) => piece.text).join(''),
    })),
    next: found.length > asked.from + asked.limit ? asked.from + asked.limit : null,
  }
}

// A document's threads, oldest first, each comment with its author's name.
export const commentsOf = async (
  db: Kysely<DB>,
  member: Member,
  id: string,
): Promise<z.infer<typeof agentComments>> => {
  if ((await documentAt(db, member, id)) === undefined) throw httpError(404, 'no such document')
  const threads = await db
    .selectFrom('comment_threads')
    .select(['id', 'quote', 'resolved_at'])
    .where('document_id', '=', id)
    .orderBy('created_at')
    .orderBy('id')
    .execute()
  const comments = await db
    .selectFrom('comments')
    .innerJoin('members', 'members.id', 'comments.author_member')
    .select([
      'comments.thread_id',
      'members.display_name',
      'comments.author_agent',
      'comments.text',
    ])
    .where('comments.thread_id', 'in', [...threads.map((each) => each.id), ''])
    .orderBy('comments.created_at')
    .orderBy('comments.id')
    .execute()
  return {
    threads: threads.map((thread) => ({
      id: thread.id,
      quote: thread.quote,
      resolved: thread.resolved_at !== null,
      comments: comments
        .filter((each) => each.thread_id === thread.id)
        .map((each) => ({ author: each.display_name, agent: each.author_agent, text: each.text })),
    })),
  }
}

const markdownOf = (blocks: readonly JSONContent[], profile: Profile): string =>
  toMarkdown({ type: 'doc', content: [...blocks] }, profile).trim()

const blocksOf = (markdown: string, profile: Profile): JSONContent[] =>
  fromMarkdown(markdown, profile).content ?? []

// A mention, as markdown writes it in either profile (FR-C-01).
const mentionLink = /\[@([^\]\n]+)\]\((?:mention|mailto):[^)\s]+\)/g

// What an agent writes, its mentions as plain words unless its token allows them (FR-G-22); a mention already in
// what it replaces is kept.
const allowedMentions = (member: Member, written: string, replaced: string): string =>
  (member.agent?.mentions ?? true)
    ? written
    : written.replaceAll(mentionLink, (link, label: string) =>
        replaced.includes(link) ? link : `@${label}`,
      )

// Where a passage is in some text, overlapping included.
const placesOf = (text: string, passage: string): number[] => {
  const found: number[] = []
  for (let at = text.indexOf(passage); at !== -1; at = text.indexOf(passage, at + 1)) found.push(at)
  return found
}

// The document with one passage of its markdown replaced: only the blocks the passage spans are read back from
// markdown, every other block kept as it is (FR-G-07). Refused when the passage is not there exactly once, saying
// how many times it is.
const passageReplaced = (
  member: Member,
  content: JSONContent,
  profile: Profile,
  old: string,
  written: string,
): JSONContent => {
  const blocks = content.content ?? []
  const parts = blocks.map((block) => markdownOf([block], profile))
  const starts = parts.map((_, at) =>
    parts.slice(0, at).reduce((length, part) => length + part.length + 2, 0),
  )
  const found = placesOf(parts.join('\n\n'), old)
  const [start] = found
  if (found.length !== 1 || start === undefined)
    throw httpError(409, 'the passage is not found exactly once', 'passage-not-once', [
      { path: 'old', code: 'found', measured: found.length },
    ])
  const end = start + old.length
  const first = starts.findLastIndex((at) => at <= start)
  const last = starts.findLastIndex((at) => at < end)
  const spanned = parts.slice(first, last + 1).join('\n\n')
  const from = start - (starts[first] ?? 0)
  const replaced =
    spanned.slice(0, from) +
    allowedMentions(member, written, old) +
    spanned.slice(from + old.length)
  return {
    ...content,
    content: [...blocks.slice(0, first), ...blocksOf(replaced, profile), ...blocks.slice(last + 1)],
  }
}

// The document with one section replaced by markdown; refused when the section is no longer there.
const sectionReplaced = (
  member: Member,
  content: JSONContent,
  profile: Profile,
  id: string,
  written: string,
): JSONContent => {
  const at = sectionAt(content, outlineOf(content), id)
  if (at === undefined)
    throw httpError(409, `no section "${id}" now: read the outline again`, 'no-such-section')
  const blocks = content.content ?? []
  const replaced = markdownOf(blocks.slice(at.start, at.end), profile)
  return {
    ...content,
    content: [
      ...blocks.slice(0, at.start),
      ...blocksOf(allowedMentions(member, written, replaced), profile),
      ...blocks.slice(at.end),
    ],
  }
}

// The document with markdown added at its end; a document with nothing in it yet, as a new one, filled.
const appended = (
  member: Member,
  content: JSONContent,
  profile: Profile,
  written: string,
): JSONContent => {
  const blocks = content.content ?? []
  const kept = markdownOf(blocks, profile) === '' ? [] : blocks
  return {
    ...content,
    content: [...kept, ...blocksOf(allowedMentions(member, written, ''), profile)],
  }
}

// The document a member, maybe through an agent, changes or comments on: one they may read, not in the trash;
// to change it, one they may edit (FR-G-14).
const writable = async (db: Kysely<DB>, member: Member, id: string, changing: boolean) => {
  const found = await documentAt(db, member, id)
  if (found === undefined) throw httpError(404, 'no such document')
  if (found.located.status === 'trashed')
    throw httpError(403, 'a document in the trash is not changed', 'trashed')
  if (changing && !found.rights.edit && found.lock !== undefined && lockedOut(found.lock, member))
    throw lockedError(found.lock)
  if (changing && !found.rights.edit)
    throw httpError(403, 'its member may only read this document, not edit it', 'no-edit-right')
}

// A passage or a section replaced, merged into the live document as the agent; the document's outline after it.
export const changeDocument = async (
  db: Kysely<DB>,
  live: LiveContent,
  change: AgentChange,
  member: Member,
  id: string,
  asked: z.infer<typeof agentChange>,
): Promise<z.infer<typeof agentDocument>> => {
  await writable(db, member, id, true)
  await change(
    id,
    (content, profile) =>
      'old' in asked
        ? passageReplaced(member, content, profile, asked.old, asked.new)
        : 'section' in asked
          ? sectionReplaced(member, content, profile, asked.section, asked.markdown)
          : appended(member, content, profile, asked.append),
    member.agent === undefined ? member.id : { member: member.id, agent: member.agent.name },
  )
  return readDocument(db, live, member, id, { outline: 'true' })
}

// A comment on a document as a whole, or a reply in one of its threads; those it concerns told as of any other.
export const commentOn = async (
  db: Kysely<DB>,
  notifier: Pick<Notifier, 'commented'>,
  changed: CommentsChanged,
  now: () => Date,
  member: Member,
  id: string,
  asked: z.infer<typeof agentComment>,
): Promise<z.infer<typeof agentCommented>> => {
  await writable(db, member, id, false)
  if (asked.thread !== undefined) {
    const thread = await db
      .selectFrom('comment_threads')
      .select('id')
      .where('id', '=', asked.thread)
      .where('document_id', '=', id)
      .executeTakeFirst()
    if (thread === undefined) throw httpError(404, 'no such thread')
  }
  const text = allowedMentions(member, asked.text, '')
  const thread = await writeComment(db, {
    documentId: id,
    thread: asked.thread,
    member: member.id,
    agent: member.agent?.name,
    text,
    at: now().toISOString(),
  })
  await notifier.commented(id, member.id, text)
  changed(id)
  return { thread }
}

const byId = z.object({ id: z.string() })
const openApi = z.looseObject({ openapi: z.string() }).describe('The OpenAPI document')

export const registerAgents = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  live: LiveContent,
  change: AgentChange,
  notifier: Pick<Notifier, 'commented'>,
  changed: CommentsChanged,
  now: () => Date,
): void => {
  const open = { agents: true }
  app.get(
    '/api/agent/documents/:id',
    {
      config: open,
      schema: {
        params: byId,
        querystring: agentRead,
        response: { 200: agentDocument, default: errorResponse },
      },
    },
    async (request, _reply) =>
      readDocument(db, live, await authenticate(request), request.params.id, request.query),
  )
  app.put(
    '/api/agent/documents/:id',
    {
      config: open,
      schema: {
        params: byId,
        body: agentChange,
        response: { 200: agentDocument, default: errorResponse },
      },
    },
    async (request, _reply) =>
      changeDocument(
        db,
        live,
        change,
        await authenticate(request),
        request.params.id,
        request.body,
      ),
  )
  app.post(
    '/api/agent/documents/:id/comments',
    {
      config: open,
      schema: {
        params: byId,
        body: agentComment,
        response: { 201: agentCommented, default: errorResponse },
      },
    },
    async (request, reply) =>
      reply
        .code(201)
        .send(
          await commentOn(
            db,
            notifier,
            changed,
            now,
            await authenticate(request),
            request.params.id,
            request.body,
          ),
        ),
  )
  app.get(
    '/api/agent/documents/:id/comments',
    {
      config: open,
      schema: { params: byId, response: { 200: agentComments, default: errorResponse } },
    },
    async (request, _reply) => commentsOf(db, await authenticate(request), request.params.id),
  )
  app.get(
    '/api/agent/search',
    {
      config: open,
      schema: { querystring: agentSearch, response: { 200: agentResults, default: errorResponse } },
    },
    async (request, _reply) => searchPassages(db, await authenticate(request), request.query),
  )
  // The API's description, to whoever has a session or a token (FR-G-21).
  app.get(
    '/api/openapi.json',
    {
      config: open,
      schema: {
        response: {
          200: openApi,
          default: errorResponse,
        },
      },
    },
    async (request, _reply) => {
      await authenticate(request)
      return openApi.parse(app.swagger())
    },
  )
}
