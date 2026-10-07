// Loads what the access rule needs about one document: its collection's roles and every ancestor's own
// grants, top first, in two queries whatever the depth (cross-cutting.md, Permissions).
import { sql, type Kysely } from 'kysely'
import type { DB } from '../storage/database-types.ts'
import { narrow, type Grant, type Place, type Rights, type Who } from './rights.ts'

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

export const placeOf = async (db: Kysely<DB>, documentId: string): Promise<Place | undefined> => {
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
    collection: {
      kind: first.kind === 'personal' ? 'personal' : 'shared',
      ownerId: first.owner_id,
      grants: grants(rows.filter((row) => row.document_id === null)),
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
  return {
    kind: first.kind === 'personal' ? 'personal' : 'shared',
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

// The collections a member may open, in one query: their personal ones, and the shared ones that give
// them a role, or all shared ones for an administrator (FR-A-06, FR-A-07, FR-A-11).
export const readableCollections = async (db: Kysely<DB>, who: Who) =>
  db
    .selectFrom('collections')
    .select(['id', 'name', 'kind'])
    .where((w) =>
      w.or([
        w.and([w('kind', '=', 'personal'), w('owner_id', '=', who.id)]),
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
    .orderBy('name')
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
    .orderBy('documents.created_at')
    .orderBy('documents.id')
    .execute()
  const children = new Map<string, { title: string; rows: GrantRow[] }>()
  for (const row of rows) {
    const child = children.get(row.id) ?? { title: row.title, rows: [] }
    if (row.right !== null && row.subject_kind !== null) {
      child.rows.push({ right: row.right, subject_kind: row.subject_kind, subject: row.subject })
    }
    children.set(row.id, child)
  }
  return [...children].flatMap(([id, child]) => {
    const rights = narrow(who, above, grants(child.rows))
    return rights.read ? [{ id, title: child.title, rights }] : []
  })
}
