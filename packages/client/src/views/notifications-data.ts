import type { Notification } from '@homelab/contract/notifications'
import { documentHref } from './sharing-data.ts'

// Values the notifications panel needs that are not words of the interface (frontend.md: the translation lint
// checks every word of the views).

const units: readonly (readonly [Intl.RelativeTimeFormatUnit, number])[] = [
  ['day', 86_400_000],
  ['hour', 3_600_000],
  ['minute', 60_000],
]

// How long ago, as the member's language says it ("5 minutes ago", "yesterday"); "now" under a minute.
export const timeAgo = (iso: string, locale: string, now: Date): string => {
  const past = new Date(iso).getTime() - now.getTime()
  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  for (const [unit, size] of units)
    if (Math.abs(past) >= size) return format.format(Math.round(past / size), unit)
  return format.format(0, 'second')
}

export const notificationsKey = ['notifications']
export const subscriptionKey = (documentId: string) => ['subscription', documentId]

// Where a notification leads: its document; its collection; a request to make a collection shared, the
// administration's requests, as the administrators may not open a personal collection (FR-B-21); a member, the
// administration's members (FR-A-24).
export const hrefOf = (notification: Notification): string =>
  notification.kind === 'sharing-request'
    ? '/admin/requests'
    : notification.about.kind === 'member'
      ? '/admin/members'
      : notification.about.kind === 'collection'
        ? `/collections/${encodeURIComponent(notification.about.id)}`
        : documentHref(notification.about.id)

// How often the unread count is read again, besides on opening and on the window's focus (S5 plan step 8).
export const countEvery = 60_000
