// Values the collections view needs that are not words of the interface (frontend.md: the translation lint checks
// every word of the views).
import type { AdminCollection } from '@homelab/contract/admin-collections'
import type { Collection } from '@homelab/contract/content'

export const adminCollectionsKey = ['admin', 'collections'] as const

// A listed collection as its roles dialog takes it: the system's administrators administer every shared one.
export const administeredCollection = (listed: AdminCollection): Collection => ({
  id: listed.id,
  name: listed.name,
  kind: 'shared',
  storage: listed.storage,
  role: 'admin',
  icon: null,
  archived: false,
  movedTo: null,
})
