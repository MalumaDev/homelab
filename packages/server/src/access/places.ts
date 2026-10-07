// Loads what the access rule needs about one document: its collection's roles and every ancestor's own
// grants, top first, in two queries whatever the depth (cross-cutting.md, Permissions).
import { sql, type Kysely } from 'kysely'
import type { DB } from '../storage/database-types.ts'
import type { Grant, Place } from './rights.ts'

interface GrantRow {
  readonly right: string
  readonly subject_kind: string
  readonly subject: string | null
}

// Rows the database's checks already constrain; anything else is not a grant.
const grantOf = (row: GrantRow): Grant | undefined => {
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
