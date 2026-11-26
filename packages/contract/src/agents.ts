// The agent's operations (FR-G-07, FR-G-14): a document as markdown, whole or as its outline and then one section;
// search answering passages a page at a time; a document's comments. Short answers, for agents that pay per token
// (NFR-051); the MCP server and the command-line client say the same (S8).
import { z } from 'zod'

export const agentRead = z.object({
  outline: z.enum(['true', 'false']).optional(),
  section: z.string().max(200).optional(),
})

export const outlineEntry = z.object({ id: z.string(), level: z.number().int(), title: z.string() })

export const agentDocument = z.object({
  id: z.string(),
  title: z.string(),
  // What the agent may do with it, its token and its member's rights together (FR-G-14).
  mayChange: z.boolean(),
  mayComment: z.boolean(),
  // The document's markdown, whole or one section; none when the outline answers instead.
  markdown: z.string().nullable(),
  outline: z.array(outlineEntry).readonly().nullable(),
  // Why the outline answers: a section no longer there, or a document too long to read whole.
  note: z.string().nullable(),
})

export const agentSearch = z.object({
  words: z.string().min(1).max(200),
  // Ten by default; more than fifty gives fifty.
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .default(10)
    .transform((asked) => Math.min(asked, 50)),
  from: z.coerce.number().int().min(0).default(0),
})

export const agentResults = z.object({
  results: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        collection: z.string(),
        passage: z.string(),
      }),
    )
    .readonly(),
  // Where the next page starts, none after the last.
  next: z.number().int().nullable(),
})

export const agentComments = z.object({
  threads: z
    .array(
      z.object({
        id: z.string(),
        // The passage commented on, none for the document as a whole.
        quote: z.string().nullable(),
        resolved: z.boolean(),
        comments: z
          // A deleted comment keeps its place in its thread, without its text.
          .array(
            z.object({
              author: z.string(),
              // The agent the author wrote it through, if one (FR-G-09).
              agent: z.string().nullable(),
              text: z.string().nullable(),
            }),
          )
          .readonly(),
      }),
    )
    .readonly(),
})

// A change: one passage, quoted as the markdown reads it and found exactly once, replaced by another; or one
// section, by its identifier, replaced by markdown (FR-G-07).
export const agentChange = z.union([
  z.object({ old: z.string().min(1).max(100_000), new: z.string().max(100_000) }),
  z.object({ section: z.string().max(200), markdown: z.string().max(100_000) }),
])

// A comment on the document as a whole, or a reply in one of its threads.
export const agentComment = z.object({
  text: z.string().trim().min(1).max(4000),
  thread: z.string().optional(),
})

export const agentCommented = z.object({ thread: z.string() })

export type OutlineEntry = z.infer<typeof outlineEntry>
