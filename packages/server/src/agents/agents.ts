// The agent's operations (components.md `agents`; S8 step 4, FR-G-07, FR-G-14, FR-G-21): plain functions of a
// member, maybe acting through an agent, and what they ask, which the HTTP routes below, the MCP server and the
// command-line client all use, so that they answer and refuse alike. A document is read as markdown, whole or as
// its outline and then one section; search answers passages a page at a time.
import {
  agentComments,
  agentDocument,
  agentRead,
  agentResults,
  agentSearch,
  type OutlineEntry,
} from '@homelab/contract/agents'
import { errorResponse } from '@homelab/contract/errors'
import { toMarkdown } from '@homelab/editor-schema/markdown'
import { fullProfile, gitProfile } from '@homelab/editor-schema/profiles'
import type { JSONContent } from '@tiptap/core'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import { z } from 'zod'
import { documentAt } from '../access/places.ts'
import { httpError, type App } from '../app.ts'
import { contentOf } from '../content/document-content.ts'
import { inGit } from '../git/parts.ts'
import type { Member } from '../identity/identity.ts'
import type { LiveContent } from '../realtime/realtime.ts'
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

// A section's blocks: its heading and all after it, up to the next heading of its level or above.
export const sectionOf = (
  content: JSONContent,
  outline: readonly Heading[],
  id: string,
): JSONContent[] | undefined => {
  const index = outline.findIndex((each) => each.id === id)
  const heading = outline[index]
  if (heading === undefined) return undefined
  const end = outline.slice(index + 1).find((each) => each.level <= heading.level)?.at
  return (content.content ?? []).slice(heading.at, end)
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
    .select(['comments.thread_id', 'members.display_name', 'comments.text'])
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
        .map((each) => ({ author: each.display_name, text: each.text })),
    })),
  }
}

const byId = z.object({ id: z.string() })
const openApi = z.looseObject({ openapi: z.string() }).describe('The OpenAPI document')

export const registerAgents = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  live: LiveContent,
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
