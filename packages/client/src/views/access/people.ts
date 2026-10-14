// Who a role, a permission or an invitation names, as the screens show them (FR-A-07, FR-A-08, FR-A-19).
import type { Role } from '@homelab/contract/content'
import type { Directory } from '@homelab/contract/identity'

export type Person =
  | { readonly kind: 'everyone' }
  | { readonly kind: 'group'; readonly name: string }
  | {
      readonly kind: 'member'
      readonly id: string
      readonly name: string
      readonly email?: string | null
    }

export const personKey = (person: Person): string =>
  person.kind === 'everyone'
    ? 'everyone'
    : person.kind === 'group'
      ? `group:${person.name}`
      : `member:${person.id}`

// What the server is sent: a member by identifier only.
export const subjectOf = (person: Person): Role['subject'] =>
  person.kind === 'member' ? { kind: 'member', id: person.id } : person

export const everyone: Person = { kind: 'everyone' }

// Directory results as people, every member first when asked for and wanted. The directory knows only
// the groups members signed in with, and the provider's groups cannot be listed, so what was typed is
// offered as a group too.
export const peopleFound = (
  found: Directory | undefined,
  {
    typed,
    withEveryone,
    everyoneMatches,
  }: { readonly typed: string; readonly withEveryone: boolean; readonly everyoneMatches: boolean },
): readonly Person[] => [
  ...(withEveryone && everyoneMatches ? [everyone] : []),
  ...(found?.groups.map((name): Person => ({ kind: 'group', name })) ?? []),
  ...(found === undefined || found.groups.includes(typed)
    ? []
    : [{ kind: 'group' as const, name: typed }]),
  ...(found?.members.map((member): Person => ({
    kind: 'member',
    id: member.id,
    name: member.name,
    email: member.email,
  })) ?? []),
]

export const initials = (name: string): string =>
  name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase()

// The rights a role, a permission or an invitation gives, and how a document's list relates to its
// parent's: named here, where they are values and not words of the interface.
export const rights = { read: 'read', edit: 'edit', admin: 'admin' } as const
export const narrowing = { inherit: 'inherit', only: 'only' } as const
export type Narrowing = (typeof narrowing)[keyof typeof narrowing]

// Text compared without case or accents, for searching by name.
export const fold = (text: string): string =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

// Who an invitation may name: a member or a group, never every member (FR-A-19).
export const invitedOf = (
  person: Person,
):
  | { readonly kind: 'member'; readonly id: string }
  | { readonly kind: 'group'; readonly name: string }
  | undefined =>
  person.kind === 'member'
    ? { kind: 'member', id: person.id }
    : person.kind === 'group'
      ? { kind: 'group', name: person.name }
      : undefined

// A field brought to the middle of the screen, so that the list it opens can be seen below it (task-89).
export const toMiddle = (element: Readonly<Pick<Element, 'scrollIntoView'>>): void => {
  element.scrollIntoView({ block: 'center' })
}
