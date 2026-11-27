// A member's notifications and their subscriptions (FR-E-06 to FR-E-11): mentioned, a comment on a document they
// commented on, a new version of a document they follow, access asked of them and access given (FR-A-14); newest first, the latest 200 kept, with the unread count.
import { z } from 'zod'

export const notificationKind = z.enum([
  'mention',
  'comment',
  'version',
  'access-request',
  'access-granted',
  // A personal collection made shared (FR-B-21): asked of the administrators, answered to its owner, or made at
  // once with the approval off.
  'sharing-request',
  'sharing-approved',
  'sharing-declined',
  'sharing-done',
  // A personal collection opened through emergency access, with the reason, and a link of it revoked there (FR-A-20,
  // FR-A-18); told to its owner.
  'emergency-access',
  'emergency-revoke',
  // A personal collection given to another member, archived or restored by an administrator, with the reason
  // (FR-B-17); told to its owner, and when given to the new owner too.
  'collection-given',
  'collection-archived',
  'collection-restored',
  // A local account paused after 10 wrong passwords (FR-A-24); told to the administrators.
  'account-paused',
  // A member's lock on a document ended early by a collection administrator (FR-C-16); told to the member.
  'lock-ended',
])

// What a notification is about: a document, or a collection (FR-E-08).
export const about = z
  .object({
    kind: z.enum(['document', 'collection', 'member']),
    id: z.string(),
    title: z.string(),
  })
  .readonly()

// An access request's note (FR-A-14).
export const accessRequest = z.object({ note: z.string().optional() })

export const notification = z
  .object({
    id: z.string(),
    kind: notificationKind,
    about,
    // Who did it; nobody when a change came from outside a git collection's files.
    actor: z.object({ id: z.string(), name: z.string() }).readonly().nullable(),
    // At most 200 characters of the comment, the note or the reason (FR-E-08); nothing for a version.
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
export type About = z.infer<typeof about>
export type Notification = z.infer<typeof notification>
export type NotificationList = z.infer<typeof notificationList>
export type Subscription = z.infer<typeof subscription>
