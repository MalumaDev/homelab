// Who may create collections (FR-B-16); who may read and edit inside one is rights.ts (components.md rule 2).
import type { Member } from '../identity/identity.ts'

export const mayCreate = (member: Member, kind: 'personal' | 'shared'): boolean =>
  kind === 'personal' || member.isAdmin
