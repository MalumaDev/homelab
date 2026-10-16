// Values the comments rail needs that are not words of the interface (frontend.md: the translation lint checks
// every word of the views).
import type { ReactionKind } from '@homelab/contract/comments'

// The fixed set, in the order it is shown (FR-E-02).
export const reactionKinds: readonly ReactionKind[] = ['like', 'heart', 'celebrate', 'question']

// Each drawn by Twemoji, as every emoji is (decision-20).
export const reactionEmoji: Readonly<Record<ReactionKind, string>> = {
  like: '👍',
  heart: '❤️',
  celebrate: '🎉',
  question: '❓',
}

// When a comment was made, as the member's language writes it.
export const commentTime = (iso: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))

// The element of a thread in the rail, which a passage reached by keyboard focuses.
export const threadElementId = (threadId: string): string => `thread-${threadId}`

export const initials = (name: string): string =>
  name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase()

// Mentions in a comment's plain text (FR-E-01, FR-E-05): `@` and a name while it is written; kept as the link a
// document's markdown writes, `[@Ann](mention:<id>)`, so that whom it mentions is known (interfaces.md).
const mentionLink = /\[@([^\]\n]+)\]\(mention:([^)\s]+)\)/g

// The name being typed after an `@` that starts a word, before the caret; undefined when none is.
export const mentionQuery = (before: string): string | undefined =>
  /(?:^|\s)@([^\s@[\]]{0,40})$/.exec(before)?.[1]

const escaped = (text: string): string => text.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)

// The text with each person chosen from the list made a link, the longest name first.
export const storedText = (text: string, chosen: ReadonlyMap<string, string>): string =>
  [...chosen]
    .toSorted(([one], [other]) => other.length - one.length)
    .reduce(
      (kept, [label, id]) =>
        kept.replaceAll(
          new RegExp(String.raw`(?<![[\p{L}\p{N}_])@${escaped(label)}(?![\p{L}\p{N}_])`, 'gu'),
          `[@${label.replaceAll(/[[\]]/g, '')}](mention:${encodeURIComponent(id)})`,
        ),
      text,
    )

export type CommentRun = { readonly text: string; readonly mention?: string }

// A kept comment as text and mentions, to be drawn.
export const commentRuns = (text: string): readonly CommentRun[] => {
  const runs: CommentRun[] = []
  let at = 0
  for (const found of text.matchAll(mentionLink)) {
    if (found.index > at) runs.push({ text: text.slice(at, found.index) })
    runs.push({ text: `@${found[1] ?? ''}`, mention: decodeURIComponent(found[2] ?? '') })
    at = found.index + found[0].length
  }
  if (at < text.length) runs.push({ text: text.slice(at) })
  return runs
}
