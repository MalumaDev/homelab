// Who may read and edit what; nothing else decides it (components.md rule 2). Until permissions exist
// (S2): an owner reaches their personal collections, an administrator the shared ones, and nobody
// reaches another's personal collection, administrators included (FR-A-06, FR-B-16, OQ-032).
import type { Member } from '../identity/identity.ts'

export interface CollectionAccess {
  readonly kind: string
  readonly owner_id: string | null
}

export const reaches = (member: Member, collection: CollectionAccess): boolean =>
  collection.kind === 'personal' ? collection.owner_id === member.id : member.isAdmin

export const mayCreate = (member: Member, kind: 'personal' | 'shared'): boolean =>
  kind === 'personal' || member.isAdmin
