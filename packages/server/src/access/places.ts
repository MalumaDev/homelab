// Loads what the access rule needs about documents: their collection's roles and every ancestor's own
// grants, top first, in two queries whatever the depth or the number (cross-cutting.md, Permissions).
import { sql, type Kysely } from 'kysely'
import type { DB } from '../storage/database-types.ts'
import { narrow, rightsAt, type Grant, type Place, type Rights, type Who } from './rights.ts'

interface GrantRow {
  readonly right: string
  readonly subject_kind: string
  readonly subject: string | null
}

// Rows the database's checks already constrain; anything else is not a grant.
export const grantOf = (row: GrantRow): Grant | undefined => {
  const right =
    row.right === 'read' || row.right === 'edit' || row.right === 'admin' ? row.right : undefined
  if (right === undefined) return undefined
  if (row.subject_kind === 'everyone') return { right, subject: { kind: 'everyone' } }
  if (row.subject === null) return undefined
  if (row.subject_kind === 'group') return { right, subject: { kind: 'group', name: row.subject } }
  if (row.subject_kind === 'member') return { right, subject: { kind: 'member', id: row.subject } }
  return undefined
}

const grants = (rows: readonly GrantRow[]): Grant[] =>
  rows.map(grantOf).filter((grant): grant is Grant => grant !== undefined)

// A personal collection's grants are its invitations: a member's once accepted, a group's at once,
// each but for the members who left (FR-A-19).
const invitationGrants = async (db: Kysely<DB>, collectionId: string): Promise<Grant[]> => {
  const rows = await db
    .selectFrom('invitations')
    .leftJoin('invitation_leaves', 'invitation_leaves.invitation_id', 'invitations.id')
    .select([
      'invitations.id',
      'invitations.right',
      'invitations.subject_kind',
      'invitations.subject',
      'invitation_leaves.member_id',
    ])
    .where('invitations.collection_id', '=', collectionId)
    .where((w) =>
      w.or([
        w('invitations.subject_kind', '=', 'group'),
        w('invitations.accepted_at', 'is not', null),
      ]),
    )
    .execute()
  const byId = new Map<string, { grant: Grant; except: string[] }>()
  for (const row of rows) {
    const grant = byId.get(row.id)?.grant ?? grantOf(row)
    if (grant === undefined) continue
    const except = byId.get(row.id)?.except ?? []
    if (row.member_id !== null) except.push(row.member_id)
    byId.set(row.id, { grant, except })
  }
  return [...byId.values()].map(({ grant, except }) => ({ ...grant, except }))
}

export type Status = 'active' | 'archived' | 'trashed'

// A document's place, with its collection and the identifiers from the top-level document down to it; its
// own status, and the one it shows: in the trash or archived when it or a document above it is (FR-B-09).
export interface Located extends Place {
  readonly collectionId: string
  readonly path: readonly string[]
  readonly ownStatus: Status
  readonly status: Status
}

const statusOf = (value: string): Status =>
  value === 'archived' || value === 'trashed' ? value : 'active'

// Where each of several documents is, with what the rule needs, in two queries whatever their number and
// depth (one more per personal collection among them, for its invitations): every chain from a document up
// to its collection's top, then every grant on those chains and on their collections.
export const placesOf = async (
  db: Kysely<DB>,
  documentIds: readonly string[],
): Promise<ReadonlyMap<string, Located>> => {
  if (documentIds.length === 0) return new Map()
  const chain = await db
    .withRecursive('chain(start, id, parent_id, collection_id, status, depth)', (q) =>
      q
        .selectFrom('documents')
        .select([
          'id as start',
          'id',
          'parent_id',
          'collection_id',
          'status',
          sql<number>`0`.as('depth'),
        ])
        .where('id', 'in', documentIds)
        .unionAll((r) =>
          r
            .selectFrom('documents')
            .innerJoin('chain', 'chain.parent_id', 'documents.id')
            .select([
              'chain.start',
              'documents.id',
              'documents.parent_id',
              'documents.collection_id',
              'documents.status',
              sql<number>`chain.depth + 1`.as('depth'),
            ]),
        ),
    )
    .selectFrom('chain')
    .innerJoin('collections', 'collections.id', 'chain.collection_id')
    .select([
      'chain.start',
      'chain.id',
      'chain.depth',
      'chain.status',
      'collections.id as collection',
      'collections.kind',
      'collections.owner_id',
      'collections.archived_at',
    ])
    .orderBy('chain.start')
    .orderBy('chain.depth', 'desc')
    .execute()
  const collections = [...new Set(chain.map((link) => link.collection))]
  const rows = await db
    .selectFrom('permissions')
    .select(['collection_id', 'document_id', 'right', 'subject_kind', 'subject'])
    .where((w) =>
      w.or([
        w.and([w('document_id', 'is', null), w('collection_id', 'in', collections)]),
        w('document_id', 'in', [...new Set(chain.map((link) => link.id))]),
      ]),
    )
    .execute()
  const invited = new Map<string, Grant[]>()
  for (const link of chain) {
    if (link.kind === 'personal' && !invited.has(link.collection)) {
      invited.set(link.collection, await invitationGrants(db, link.collection))
    }
  }
  const places = new Map<string, Located>()
  for (const start of new Set(chain.map((link) => link.start))) {
    const own = chain.filter((link) => link.start === start)
    const first = own[0]
    if (first === undefined) continue
    const statuses = own.map((link) => statusOf(link.status))
    places.set(start, {
      collectionId: first.collection,
      path: own.map((link) => link.id),
      ownStatus: statuses.at(-1) ?? 'active',
      status: statuses.includes('trashed')
        ? 'trashed'
        : statuses.includes('archived')
          ? 'archived'
          : 'active',
      collection: {
        id: first.collection,
        kind: first.kind === 'personal' ? 'personal' : 'shared',
        ownerId: first.owner_id,
        archived: first.archived_at !== null,
        grants:
          first.kind === 'personal'
            ? (invited.get(first.collection) ?? [])
            : grants(
                rows.filter(
                  (row) => row.document_id === null && row.collection_id === first.collection,
                ),
              ),
      },
      documents: own.map((link) => ({
        grants: grants(rows.filter((row) => row.document_id === link.id)),
      })),
    })
  }
  return places
}

export const placeOf = async (db: Kysely<DB>, documentId: string): Promise<Located | undefined> =>
  (await placesOf(db, [documentId])).get(documentId)

// A collection and its own roles, for what happens at its top level; undefined when it does not exist.
export const collectionOf = async (
  db: Kysely<DB>,
  collectionId: string,
): Promise<Place['collection'] | undefined> => {
  const rows = await db
    .selectFrom('collections')
    .leftJoin('permissions', (join) =>
      join
        .onRef('permissions.collection_id', '=', 'collections.id')
        .on('permissions.document_id', 'is', null),
    )
    .select([
      'collections.kind',
      'collections.owner_id',
      'collections.archived_at',
      'permissions.right',
      'permissions.subject_kind',
      'permissions.subject',
    ])
    .where('collections.id', '=', collectionId)
    .execute()
  const first = rows[0]
  if (first === undefined) return undefined
  if (first.kind === 'personal') {
    return {
      id: collectionId,
      kind: 'personal',
      ownerId: first.owner_id,
      archived: first.archived_at !== null,
      grants: await invitationGrants(db, collectionId),
    }
  }
  return {
    id: collectionId,
    kind: 'shared',
    ownerId: first.owner_id,
    // Archived once moved from the desktop app's local mode onto a server (FR-G-27).
    archived: first.archived_at !== null,
    grants: grants(
      rows.flatMap((row) =>
        row.right === null || row.subject_kind === null
          ? []
          : [{ right: row.right, subject_kind: row.subject_kind, subject: row.subject }],
      ),
    ),
  }
}

// The collections a member may open, in one query: their personal ones and those they were invited
// to, and the shared ones that give them a role, or all shared ones for an administrator (FR-A-06, FR-A-07, FR-A-11);
// in the member's own order, then by name (FR-B-22).
export const readableCollections = async (db: Kysely<DB>, who: Who) =>
  db
    .selectFrom('collections')
    .leftJoin('collection_order', (join) =>
      join
        .onRef('collection_order.collection_id', '=', 'collections.id')
        .on('collection_order.member_id', '=', who.id),
    )
    .select([
      'collections.id',
      'collections.name',
      'collections.kind',
      'collections.storage',
      'collections.icon',
      'collections.archived_at',
      'collections.moved_to',
    ])
    .where((w) =>
      w.or([
        w.and([w('kind', '=', 'personal'), w('owner_id', '=', who.id)]),
        // Opened through emergency access, while it lasts (FR-A-20): read-only, as `rights.ts` says.
        ...(who.isAdmin && (who.emergency ?? []).length > 0
          ? [w.and([w('kind', '=', 'personal'), w('collections.id', 'in', who.emergency ?? [])])]
          : []),
        // Invited: by name and accepted, or through a group the member is in; and not left.
        w.and([
          w('kind', '=', 'personal'),
          w.exists(
            w
              .selectFrom('invitations')
              .select('invitations.id')
              .whereRef('invitations.collection_id', '=', 'collections.id')
              .where((s) =>
                s.or([
                  s.and([
                    s('invitations.subject_kind', '=', 'member'),
                    s('invitations.subject', '=', who.id),
                    s('invitations.accepted_at', 'is not', null),
                  ]),
                  ...(who.groups.length === 0
                    ? []
                    : [
                        s.and([
                          s('invitations.subject_kind', '=', 'group'),
                          s('invitations.subject', 'in', who.groups),
                        ]),
                      ]),
                ]),
              )
              .where((s) =>
                s.not(
                  s.exists(
                    s
                      .selectFrom('invitation_leaves')
                      .select('invitation_leaves.member_id')
                      .whereRef('invitation_leaves.invitation_id', '=', 'invitations.id')
                      .where('invitation_leaves.member_id', '=', who.id),
                  ),
                ),
              ),
          ),
        ]),
        w.and([
          w('kind', '=', 'shared'),
          who.isAdmin
            ? w.lit(true)
            : w.exists(
                w
                  .selectFrom('permissions')
                  .select('permissions.id')
                  .whereRef('permissions.collection_id', '=', 'collections.id')
                  .where('permissions.document_id', 'is', null)
                  .where((s) =>
                    s.or([
                      s('permissions.subject_kind', '=', 'everyone'),
                      s.and([
                        s('permissions.subject_kind', '=', 'member'),
                        s('permissions.subject', '=', who.id),
                      ]),
                      ...(who.groups.length === 0
                        ? []
                        : [
                            s.and([
                              s('permissions.subject_kind', '=', 'group'),
                              s('permissions.subject', 'in', who.groups),
                            ]),
                          ]),
                    ]),
                  ),
              ),
        ]),
      ]),
    )
    .orderBy(sql`collection_order.position is null`)
    .orderBy('collection_order.position')
    .orderBy('collections.name')
    .execute()

// The children of a document, or the top level when the parent is none, that a member may read, with what
// they may do on each: one query, then the rule's narrowing step on each child (FR-A-08, FR-A-09).
export const readableChildren = async (
  db: Kysely<DB>,
  who: Who,
  collectionId: string,
  parentId: string | null,
  above: Rights,
) => {
  if (!above.read) return []
  const rows = await db
    .selectFrom('documents')
    .leftJoin('permissions', 'permissions.document_id', 'documents.id')
    .select([
      'documents.id',
      'documents.title',
      'documents.icon',
      'documents.created_at',
      'permissions.right',
      'permissions.subject_kind',
      'permissions.subject',
    ])
    .where('documents.collection_id', '=', collectionId)
    .where('documents.parent_id', parentId === null ? 'is' : '=', parentId)
    // Archived and trashed documents leave the tree, their children with them (FR-B-07, FR-B-09); templates
    // are never in it (FR-B-11).
    .where('documents.status', '=', 'active')
    .where('documents.template', '=', 0)
    .orderBy('documents.position')
    .orderBy('documents.created_at')
    .execute()
  const children = new Map<string, { title: string; icon: string | null; rows: GrantRow[] }>()
  for (const row of rows) {
    const child = children.get(row.id) ?? { title: row.title, icon: row.icon, rows: [] }
    if (row.right !== null && row.subject_kind !== null) {
      child.rows.push({ right: row.right, subject_kind: row.subject_kind, subject: row.subject })
    }
    children.set(row.id, child)
  }
  const visible = [...children].flatMap(([id, child]) => {
    const rights = narrow(who, above, grants(child.rows))
    return rights.read ? [{ id, title: child.title, icon: child.icon, rights }] : []
  })
  // Whether each holds a document the member may read: one more query for all of them.
  const below =
    visible.length === 0
      ? []
      : await db
          .selectFrom('documents')
          .leftJoin('permissions', 'permissions.document_id', 'documents.id')
          .select([
            'documents.id',
            'documents.parent_id',
            'permissions.right',
            'permissions.subject_kind',
            'permissions.subject',
          ])
          .where(
            'documents.parent_id',
            'in',
            visible.map((child) => child.id),
          )
          .where('documents.status', '=', 'active')
          .execute()
  const grandchildren = new Map<string, { parent: string; rows: GrantRow[] }>()
  for (const row of below) {
    if (row.parent_id === null) continue
    const grandchild = grandchildren.get(row.id) ?? { parent: row.parent_id, rows: [] }
    if (row.right !== null && row.subject_kind !== null) {
      grandchild.rows.push({
        right: row.right,
        subject_kind: row.subject_kind,
        subject: row.subject,
      })
    }
    grandchildren.set(row.id, grandchild)
  }
  const rightsOf = new Map(visible.map((child) => [child.id, child.rights]))
  const withChildren = new Set(
    [...grandchildren.values()].flatMap(({ parent, rows: theirs }) => {
      const parentRights = rightsOf.get(parent)
      return parentRights !== undefined && narrow(who, parentRights, grants(theirs)).read
        ? [parent]
        : []
    }),
  )
  return visible.map((child) => ({ ...child, hasChildren: withChildren.has(child.id) }))
}

// A document's lock while it holds (FR-C-16): a lock past its time is removed by `endExpiredLocks`, within seconds.
export interface Lock {
  readonly memberId: string
  readonly name: string
  readonly keepOut: 'everyone' | 'agents' | 'others'
  readonly until: string
}

export const lockOf = async (db: Kysely<DB>, documentId: string): Promise<Lock | undefined> => {
  const row = await db
    .selectFrom('document_locks')
    .innerJoin('members', 'members.id', 'document_locks.member_id')
    .select([
      'document_locks.member_id',
      'members.display_name',
      'document_locks.keep_out',
      'document_locks.until',
    ])
    .where('document_locks.document_id', '=', documentId)
    .executeTakeFirst()
  return row === undefined
    ? undefined
    : {
        memberId: row.member_id,
        name: row.display_name,
        keepOut: row.keep_out === 'agents' || row.keep_out === 'others' ? row.keep_out : 'everyone',
        until: row.until,
      }
}

// Whether a lock keeps this member, or this agent of theirs, to reading (FR-C-16): everyone but its editor, every
// agent, or everyone but its editor and their agents.
export const lockedOut = (lock: Lock | undefined, who: Who): boolean => {
  if (lock === undefined) return false
  const editor = who.id === lock.memberId
  if (lock.keepOut === 'agents') return who.agent !== undefined
  if (lock.keepOut === 'others') return !editor
  return !editor || who.agent !== undefined
}

// The locks past their time removed (FR-C-16).
export const endExpiredLocks = async (db: Kysely<DB>, now: () => Date): Promise<void> => {
  await db.deleteFrom('document_locks').where('until', '<=', now().toISOString()).execute()
}

// A document the member may read, where it is, what they may do there, a lock keeping them to reading, and its
// lock; undefined otherwise, which every route answers as 404 (FR-A-11).
export const documentAt = async (db: Kysely<DB>, who: Who, documentId: string) => {
  const located = await placeOf(db, documentId)
  const rights = located === undefined ? undefined : rightsAt(who, located)
  if (located === undefined || rights === undefined || !rights.read) return undefined
  const lock = await lockOf(db, documentId)
  return { located, rights: lockedOut(lock, who) ? { ...rights, edit: false } : rights, lock }
}
