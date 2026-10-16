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
