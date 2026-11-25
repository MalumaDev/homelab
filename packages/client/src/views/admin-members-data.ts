// Values the members view needs that are not words of the interface (frontend.md: the translation lint checks every
// word of the views).
import type { AdminMember } from '@homelab/contract/admin-members'
import { fold } from '../ui/icon-search.ts'

export const adminMembersKey = ['admin', 'members'] as const

// A member found by name, e-mail or group, accents and case aside.
export const memberMatches = (member: AdminMember, query: string): boolean =>
  fold([member.name, member.email ?? '', ...member.groups].join(' ')).includes(fold(query))

// A local account's groups: those ticked and those typed, separated by commas, each once (FR-A-21).
export const groupsFrom = (ticked: readonly string[], typed: string): readonly string[] =>
  Array.from(
    new Set(
      [...ticked, ...typed.split(',').map((each) => each.trim())].filter((each) => each !== ''),
    ),
  )
