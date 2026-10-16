import { expect, test } from 'vitest'
import { timeAgo } from './notifications-data.ts'

const now = new Date('2026-10-16T12:00:00.000Z')

test('how long ago a notification came, in the member’s language', () => {
  expect(timeAgo('2026-10-16T11:55:00.000Z', 'en', now)).toBe('5 minutes ago')
  expect(timeAgo('2026-10-16T09:00:00.000Z', 'en', now)).toBe('3 hours ago')
  expect(timeAgo('2026-10-15T12:00:00.000Z', 'it', now)).toBe('ieri')
  expect(timeAgo('2026-10-16T11:59:40.000Z', 'en', now)).toBe('now')
})
