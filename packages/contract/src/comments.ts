// A document's comments (FR-E-01 to FR-E-04, FR-E-16; decision-26): threads on a passage or on the whole
// document, each of a first comment and its replies, with reactions from a fixed set; a passage held as two Yjs
// relative positions the browser makes and resolves (encoded, base64), with the words it was made on.
import { z } from 'zod'

export const reactionKind = z.enum(['like', 'heart', 'celebrate', 'question'])

const person = z.object({ id: z.string(), name: z.string() }).readonly()

// Yjs's encoding of a relative position, as base64; small by nature, bounded here.
const position = z.base64().max(512)

export const passage = z
  .object({
    start: position,
    end: position,
    // The words the comment was made on, kept when it is detached (FR-E-04).
    quote: z.string().max(500),
  })
  .readonly()

export const commentText = z.string().trim().min(1).max(4000)

export const newThread = z.object({ text: commentText, passage: passage.optional() })
export const newReply = z.object({ text: commentText })
export const resolution = z.object({ resolved: z.boolean() })

export const comment = z
  .object({
    id: z.string(),
    author: person,
    // The agent that wrote it for its author, by its token's name (FR-G-09); none for the member themselves.
    agent: z.string().nullable(),
    // Nothing once deleted: the comment is shown as deleted, its replies kept (FR-E-03).
    text: z.string().nullable(),
    createdAt: z.string(),
    reactions: z
      .array(z.object({ kind: reactionKind, by: z.array(person).readonly() }).readonly())
      .readonly(),
  })
  .readonly()

export const thread = z
  .object({
    id: z.string(),
    passage: passage.nullable(),
    resolved: z.object({ by: person, at: z.string() }).readonly().nullable(),
    comments: z.array(comment).readonly(),
  })
  .readonly()

export const threadList = z.object({ threads: z.array(thread).readonly() })

export type ReactionKind = z.infer<typeof reactionKind>
export type Passage = z.infer<typeof passage>
export type Comment = z.infer<typeof comment>
export type Thread = z.infer<typeof thread>
export type ThreadList = z.infer<typeof threadList>
