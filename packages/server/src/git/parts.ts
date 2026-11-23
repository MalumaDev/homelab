// Where a document's file lives (FR-G-01; decision-25; S9a step 5b). A part is what one repository holds: a git
// collection's documents, or, in a database collection, the documents under a bound one, in the binding's own
// repository. The bound document itself stays in the database: it is the folder its subtree's files are laid out in.
// A part's key names its repository and its queue: the collection's id, or the bound document's.
import { sql, type Kysely, type RawBuilder } from 'kysely'
import type { DB } from '../storage/database-types.ts'

export interface Part {
  readonly key: string
  readonly collectionId: string
  // The bound document; none for a git collection.
  readonly rootId: string | null
  // The folder its files are laid out in now, in its repository.
  readonly folder: string
  // The last commit the system knows; none before its repository has one.
  readonly head: string | null
}

// The part a key names.
export const partOf = async (db: Kysely<DB>, key: string): Promise<Part | undefined> => {
  const collection = await db
    .selectFrom('collections')
    .select(['storage', 'git_folder', 'git_head'])
    .where('id', '=', key)
    .executeTakeFirst()
  if (collection?.storage === 'git')
    return {
      key,
      collectionId: key,
      rootId: null,
      folder: collection.git_folder,
      head: collection.git_head,
    }
  const bound = await db
    .selectFrom('git_bindings')
    .select(['collection_id', 'folder', 'git_folder', 'git_head'])
    .where('document_id', '=', key)
    .executeTakeFirst()
  return bound === undefined
    ? undefined
    : {
        key,
        collectionId: bound.collection_id,
        rootId: key,
        folder: bound.git_folder ?? bound.folder,
        head: bound.git_head,
      }
}

// A document and every document above it.
const upFrom = (documentId: string): RawBuilder<string> =>
  sql<string>`(with recursive up(id, parent_id) as (
    select id, parent_id from documents where id = ${documentId}
    union all
    select documents.id, documents.parent_id from documents join up on documents.id = up.parent_id
  ) select id from up)`

// Every document under one, itself left out.
export const below = (documentId: string): RawBuilder<string> =>
  sql<string>`(with recursive below(id) as (
    select id from documents where parent_id = ${documentId}
    union all
    select documents.id from documents join below on documents.parent_id = below.id
  ) select id from below)`

// The part a document is in, or whose bound document it is.
export const partAt = async (db: Kysely<DB>, documentId: string): Promise<Part | undefined> => {
  const row = await db
    .selectFrom('documents')
    .innerJoin('collections', 'collections.id', 'documents.collection_id')
    .select(['documents.collection_id', 'collections.storage'])
    .where('documents.id', '=', documentId)
    .executeTakeFirst()
  if (row === undefined) return undefined
  if (row.storage === 'git') return partOf(db, row.collection_id)
  const bound = await db
    .selectFrom('git_bindings')
    .select('document_id')
    .where('document_id', 'in', upFrom(documentId))
    .executeTakeFirst()
  return bound?.document_id == null ? undefined : partOf(db, bound.document_id)
}

// Whether a document's file is in a repository: it is edited with the git profile, its body read from its file.
export const inGit = async (db: Kysely<DB>, documentId: string): Promise<boolean> => {
  const part = await partAt(db, documentId)
  return part !== undefined && part.rootId !== documentId
}

// Whether a binding of a subtree is at or under a document: it could not go into another part.
export const holdsBinding = async (db: Kysely<DB>, documentId: string): Promise<boolean> =>
  (await db
    .selectFrom('git_bindings')
    .select('id')
    .where((w) =>
      w.or([w('document_id', '=', documentId), w('document_id', 'in', below(documentId))]),
    )
    .executeTakeFirst()) !== undefined

// The identifiers of a part's documents, as a subquery.
export const documentsOf = (part: Part): RawBuilder<string> =>
  part.rootId === null
    ? sql<string>`(select id from documents where collection_id = ${part.collectionId})`
    : below(part.rootId)

// A part's last commit, or the folder its files are now in, kept where the part keeps them.
export const keepPart = async (
  db: Kysely<DB>,
  part: Part,
  kept: { readonly head?: string; readonly folder?: string },
): Promise<void> => {
  if (part.rootId === null)
    await db
      .updateTable('collections')
      .set({
        ...(kept.head === undefined ? {} : { git_head: kept.head }),
        ...(kept.folder === undefined ? {} : { git_folder: kept.folder }),
      })
      .where('id', '=', part.key)
      .execute()
  else
    await db
      .updateTable('git_bindings')
      .set({
        ...(kept.head === undefined ? {} : { git_head: kept.head }),
        ...(kept.folder === undefined ? {} : { git_folder: kept.folder }),
      })
      .where('document_id', '=', part.key)
      .execute()
}
