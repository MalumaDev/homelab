// Loads what the access rule needs about one document: its collection's roles and every ancestor's own
// grants, top first, in two queries whatever the depth (cross-cutting.md, Permissions).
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

// A document's place, with its collection and the identifiers from the top-level document down to it.
export interface Located extends Place {
  readonly collectionId: string
  readonly path: readonly string[]
}

export const placeOf = async (db: Kysely<DB>, documentId: string): Promise<Located | undefined> => {
  const chain = await db
    .withRecursive('chain(id, parent_id, collection_id, depth)', (q) =>
      q
        .selectFrom('documents')
        .select(['id', 'parent_id', 'collection_id', sql<number>`0`.as('depth')])
        .where('id', '=', documentId)
        .unionAll((r) =>
          r
            .selectFrom('documents')
            .innerJoin('chain', 'chain.parent_id', 'documents.id')
            .select([
              'documents.id',
              'documents.parent_id',
              'documents.collection_id',
              sql<number>`chain.depth + 1`.as('depth'),
            ]),
        ),
    )
    .selectFrom('chain')
    .innerJoin('collections', 'collections.id', 'chain.collection_id')
    .select([
      'chain.id',
      'chain.depth',
      'collections.id as collection',
      'collections.kind',
      'collections.owner_id',
    ])
    .orderBy('chain.depth', 'desc')
    .execute()
  const first = chain[0]
  if (first === undefined) return undefined
  const rows = await db
    .selectFrom('permissions')
    .select(['document_id', 'right', 'subject_kind', 'subject'])
    .where('collection_id', '=', first.collection)
    .where((w) =>
      w.or([
        w('document_id', 'is', null),
        w(
          'document_id',
          'in',
          chain.map((link) => link.id),
        ),
      ]),
    )
    .execute()
  return {
    collectionId: first.collection,
    path: chain.map((link) => link.id),
    collection: {
      kind: first.kind === 'personal' ? 'personal' : 'shared',
      ownerId: first.owner_id,
      grants:
        first.kind === 'personal'
          ? await invitationGrants(db, first.collection)
          : grants(rows.filter((row) => row.document_id === null)),
    },
    documents: chain.map((link) => ({
      grants: grants(rows.filter((row) => row.document_id === link.id)),
    })),
  }
}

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
      kind: 'personal',
      ownerId: first.owner_id,
      grants: await invitationGrants(db, collectionId),
    }
  }
  return {
    kind: 'shared',
    ownerId: first.owner_id,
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
    .select(['collections.id', 'collections.name', 'collections.kind'])
    .where((w) =>
      w.or([
        w.and([w('kind', '=', 'personal'), w('owner_id', '=', who.id)]),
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
      'documents.created_at',
      'permissions.right',
      'permissions.subject_kind',
      'permissions.subject',
    ])
    .where('documents.collection_id', '=', collectionId)
    .where('documents.parent_id', parentId === null ? 'is' : '=', parentId)
    .orderBy('documents.position')
    .orderBy('documents.created_at')
    .execute()
  const children = new Map<string, { title: string; rows: GrantRow[] }>()
  for (const row of rows) {
    const child = children.get(row.id) ?? { title: row.title, rows: [] }
    if (row.right !== null && row.subject_kind !== null) {
      child.rows.push({ right: row.right, subject_kind: row.subject_kind, subject: row.subject })
    }
    children.set(row.id, child)
  }
  const visible = [...children].flatMap(([id, child]) => {
    const rights = narrow(who, above, grants(child.rows))
    return rights.read ? [{ id, title: child.title, rights }] : []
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

// A document the member may read, where it is and what they may do there; undefined otherwise, which
// every route answers as 404 (FR-A-11).
export const documentAt = async (db: Kysely<DB>, who: Who, documentId: string) => {
  const located = await placeOf(db, documentId)
  const rights = located === undefined ? undefined : rightsAt(who, located)
  return located === undefined || rights === undefined || !rights.read
    ? undefined
    : { located, rights }
}
