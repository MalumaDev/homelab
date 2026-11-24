// What the Personal collections page and the emergency banner work out (FR-A-20): their queries' keys, and the
// minutes an emergency access has left.
import type { PersonalCollection } from '@homelab/contract/admin-emergency'

export const personalCollectionsKey = ['admin', 'personal-collections']
export const emergencySharesKey = (collectionId: string) => [
  'admin',
  'personal-collections',
  collectionId,
  'shares',
]

// Whole minutes, rounded up: one minute left until it is over.
export const minutesLeft = (endsAt: string, now: Date): number =>
  Math.max(0, Math.ceil((Date.parse(endsAt) - now.getTime()) / 60_000))

export const inEmergency = (collection: PersonalCollection, now: Date): boolean =>
  collection.emergency !== null && minutesLeft(collection.emergency.endsAt, now) > 0

// What an administrator does to one, each with a reason (FR-A-20, FR-B-17).
const personalActions = ['emergency', 'give', 'archive', 'restore'] as const
export type PersonalAction = (typeof personalActions)[number]
export const isPersonalAction = (key: unknown): key is PersonalAction =>
  personalActions.some((each) => each === key)
export const emergencyAction: PersonalAction = 'emergency'
