// The agent's operations (FR-G-07, FR-G-14): a document as markdown, whole or as its outline and then one section;
// search answering passages a page at a time; a document's comments. Short answers, for agents that pay per token
// (NFR-051); the MCP server and the command-line client say the same (S8).
import { z } from 'zod'
import type { ErrorResponse } from './errors.ts'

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

// A change: one passage, quoted as the markdown reads it and found exactly once, replaced by another; one section,
// by its identifier, replaced by markdown; or markdown added at the end, as into a new document (FR-G-07).
export const agentChange = z.union([
  z.object({ old: z.string().min(1).max(100_000), new: z.string().max(100_000) }),
  z.object({ section: z.string().max(200), markdown: z.string().max(100_000) }),
  z.object({ append: z.string().min(1).max(100_000) }),
])

// A comment on the document as a whole, or a reply in one of its threads.
export const agentComment = z.object({
  text: z.string().trim().min(1).max(4000),
  thread: z.string().optional(),
})

export const agentCommented = z.object({ thread: z.string() })

// What a document, a passage found or a comment says, marked as content to read, apart from the answer's own words,
// the same through the MCP server and the command line (FR-G-22): between two lines of its own, a closing mark in it
// made harmless, so that its text cannot end the mark early. The API answers the text as it is.
const closing = /<\/content-to-read/gi
export const contentToRead = (text: string): string =>
  `<content-to-read>\n${text.replaceAll(closing, '<\\/content-to-read')}\n</content-to-read>`

export const markedDocument = (
  answer: Readonly<z.infer<typeof agentDocument>>,
): z.infer<typeof agentDocument> => ({
  ...answer,
  markdown: answer.markdown === null ? null : contentToRead(answer.markdown),
})

export const markedResults = (
  answer: Readonly<z.infer<typeof agentResults>>,
): z.infer<typeof agentResults> => ({
  ...answer,
  results: answer.results.map((each) => ({ ...each, passage: contentToRead(each.passage) })),
})

export const markedComments = (
  answer: Readonly<z.infer<typeof agentComments>>,
): z.infer<typeof agentComments> => ({
  threads: answer.threads.map((thread) => ({
    ...thread,
    quote: thread.quote === null ? null : contentToRead(thread.quote),
    comments: thread.comments.map((each) => ({
      ...each,
      text: each.text === null ? null : contentToRead(each.text),
    })),
  })),
})

// The words a refusal is told to an agent in, the same through the MCP server and the command line (FR-G-14,
// FR-G-20): what is missing and what to do; the section asked for, when one was.
export const refusalWords = (
  error: Readonly<Omit<ErrorResponse, 'violations'>> & {
    readonly violations: readonly Readonly<ErrorResponse['violations'][number]>[]
  },
  section?: string,
): string => {
  const measured = (code: string) =>
    String(error.violations.find((each) => each.code === code)?.measured ?? 0)
  const value = (path: string) => error.violations.find((each) => each.path === path)?.value ?? ''
  const words: Readonly<Record<string, string>> = {
    'token-expired': 'The token expired: its member makes a new one.',
    'token-reads-only': 'This token only reads: its member makes one that also writes.',
    'password-change-required': 'Its member must first change their temporary password.',
    'not-for-agents': 'Agents are not let in here.',
    'no-edit-right':
      'Its member may only read this document: changing it needs the edit permission. A comment is allowed.',
    trashed: 'The document is in the trash: it is neither changed nor commented on.',
    locked: `The document is locked by ${value('lock.by')} until ${value('lock.until')}: it is only read until then.`,
    'passage-not-once': `The passage was found ${measured('found')} times: quote it as the markdown reads it, enough of it to be found exactly once.`,
    'no-such-section': `No section "${section ?? ''}" now: its heading changed or was removed. The outline as it is now:`,
    'rate-limited': `Too many requests for this token: wait ${measured('wait')} seconds.`,
    'name-taken': 'Another token of this member has that name.',
    unauthorized: 'The token is unknown or revoked: its member makes a new one.',
    not_found: 'No such document or thread, or its member may not read it.',
    forbidden: 'Its member may not do this.',
    bad_request: `The request is not valid: ${error.violations.map((each) => `${each.path} ${each.code}`).join(', ')}.`,
  }
  return words[error.code] ?? `Refused (${String(error.status)} ${error.code}).`
}

export type OutlineEntry = z.infer<typeof outlineEntry>
