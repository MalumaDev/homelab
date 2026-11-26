// What a member may do at one place in a collection: the one rule every way in uses (components.md
// rule 2). Roles come from the collection (FR-A-07); each document on the way down may narrow who reads
// and who edits, never widen it (FR-A-08, FR-A-09); editing includes reading (FR-A-10).

export type Right = 'read' | 'edit' | 'admin'

export type Subject =
  | { readonly kind: 'everyone' }
  | { readonly kind: 'group'; readonly name: string }
  | { readonly kind: 'member'; readonly id: string }

export interface Grant {
  readonly right: Right
  readonly subject: Subject
  // Members it no longer counts for: those who left a personal collection they were given (FR-A-19).
  readonly except?: readonly string[]
}

export interface Who {
  readonly id: string
  readonly groups: readonly string[]
  readonly isAdmin: boolean
  // The personal collections an administrator reads through emergency access, while it lasts (FR-A-20).
  readonly emergency?: readonly string[]
  // The agent acting for them, kept out by a lock that keeps out agents (FR-C-16).
  readonly agent?: { readonly id: string }
}

export interface Place {
  readonly collection: {
    readonly id: string
    readonly kind: 'personal' | 'shared'
    readonly ownerId: string | null
    readonly grants: readonly Grant[]
    // Archived by an administrator: read-only for everyone (FR-B-17).
    readonly archived?: boolean
  }
  // From the top-level document down to the place itself; empty for the collection's top level.
  readonly documents: readonly { readonly grants: readonly Grant[] }[]
}

export interface Rights {
  readonly read: boolean
  readonly edit: boolean
  readonly administer: boolean
}

const all: Rights = { read: true, edit: true, administer: true }
const readOnly: Rights = { read: true, edit: false, administer: false }

const names = (who: Who, subject: Subject): boolean =>
  subject.kind === 'everyone' ||
  (subject.kind === 'group' && who.groups.includes(subject.name)) ||
  (subject.kind === 'member' && subject.id === who.id)

const named = (who: Who, grants: readonly Grant[], right: Right): boolean =>
  grants.some(
    (grant) =>
      grant.right === right && names(who, grant.subject) && !(grant.except ?? []).includes(who.id),
  )

// What a collection's grants give a member who does not administer it.
const granted = (who: Who, grants: readonly Grant[]): Rights => {
  const edit = named(who, grants, 'edit')
  return { read: edit || named(who, grants, 'read'), edit, administer: false }
}

// What a member may do at a collection's top level; in an archived one, read at most (FR-B-17).
export const collectionRights = (who: Who, collection: Place['collection']): Rights => {
  const rights = unarchived(who, collection)
  return collection.archived === true ? { ...rights, edit: false, administer: false } : rights
}

const unarchived = (who: Who, collection: Place['collection']): Rights => {
  // A personal collection is its owner's, and whoever they invited; never an administrator's as such
  // (FR-B-16, FR-A-06, FR-A-19).
  if (collection.kind === 'personal') {
    if (collection.ownerId === who.id) return all
    const own = granted(who, collection.grants)
    // Through emergency access, an administrator reads it and edits nothing (FR-A-20).
    return !own.read && throughEmergency(who, collection) ? readOnly : own
  }
  // Administrators, and a collection's own administrators, see and change everything in it (FR-A-06,
  // FR-A-07, FR-A-12).
  if (who.isAdmin || named(who, collection.grants, 'admin')) return all
  return granted(who, collection.grants)
}

// An administrator reaches a personal collection they have no role in only through emergency access (FR-A-20).
export const throughEmergency = (who: Who, collection: Place['collection']): boolean =>
  collection.kind === 'personal' &&
  collection.ownerId !== who.id &&
  who.isAdmin &&
  (who.emergency ?? []).includes(collection.id) &&
  !granted(who, collection.grants).read

// One step down: a document's own grants narrow what its parent allows, never widen it.
export const narrow = (who: Who, above: Rights, grants: readonly Grant[]): Rights => {
  if (above.administer) return all
  const editors = grants.filter((grant) => grant.right === 'edit')
  const readers = grants.filter((grant) => grant.right === 'read')
  const editsHere = editors.length === 0 || named(who, editors, 'edit')
  const readsHere =
    readers.length === 0 || named(who, readers, 'read') || (editors.length > 0 && editsHere)
  const read = above.read && readsHere
  return { read, edit: above.edit && editsHere && read, administer: false }
}

// The member's role in a collection, as the screens name it (FR-A-07, FR-A-13).
export const roleOf = (
  who: Who,
  collection: Place['collection'],
): 'owner' | 'admin' | 'writer' | 'reader' => {
  // Archived, everyone reads it only (FR-B-17).
  if (collection.archived === true) return 'reader'
  if (collection.kind === 'personal' && collection.ownerId === who.id) return 'owner'
  const rights = collectionRights(who, collection)
  if (rights.administer) return 'admin'
  return rights.edit ? 'writer' : 'reader'
}

export const rightsAt = (who: Who, place: Place): Rights =>
  place.documents.reduce(
    (above, { grants }) => narrow(who, above, grants),
    collectionRights(who, place.collection),
  )
