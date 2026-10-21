// A member's notifications and their subscriptions (FR-E-06 to FR-E-11): mentioned, a comment on a document they
// commented on, a new version of a document they follow, access asked of them and access given (FR-A-14); newest first, the latest 200 kept, with the unread count.
import { z } from 'zod'

export const notificationKind = z.enum([
  'mention',
  'comment',
  'version',
  'access-request',
  'access-granted',
])

// An access request's note (FR-A-14).
export const accessRequest = z.object({ note: z.string().optional() })

export const notification = z
  .object({
    id: z.string(),
    kind: notificationKind,
    document: z.object({ id: z.string(), title: z.string() }).readonly(),
    // Who did it; nobody when a change came from outside a git collection's files.
    actor: z.object({ id: z.string(), name: z.string() }).readonly().nullable(),
    // At most 200 characters of the comment or the note (FR-E-08); nothing for a version.
    text: z.string().max(200).nullable(),
    createdAt: z.string(),
    read: z.boolean(),
  })
  .readonly()

export const notificationList = z.object({
  notifications: z.array(notification).readonly(),
  unread: z.number().int().nonnegative(),
})

export const subscription = z.object({ subscribed: z.boolean() })

export type NotificationKind = z.infer<typeof notificationKind>
export type Notification = z.infer<typeof notification>
export type NotificationList = z.infer<typeof notificationList>
export type Subscription = z.infer<typeof subscription>
