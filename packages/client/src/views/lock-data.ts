// Values the lock needs that are not words of the interface (frontend.md: the translation lint checks every word of
// the views).
import type { NewLock } from '@homelab/contract/content'

export type KeepOut = NewLock['keepOut'] & string
export const keepOuts = { everyone: 'everyone', agents: 'agents', others: 'others' } as const
export const keepOutOf = (value: unknown): KeepOut =>
  value === 'agents' || value === 'others' ? value : 'everyone'

export type Minutes = NewLock['minutes']
export const durations: readonly Minutes[] = [15, 30, 60, 120]
export const minutesOf = (value: unknown): Minutes =>
  durations.find((each) => String(each) === String(value)) ?? 30

// A lock's time as the member's language writes the hour.
export const lockTime = (iso: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, { timeStyle: 'short' }).format(new Date(iso))

export const lockKey = (documentId: string) => ['document', documentId]
