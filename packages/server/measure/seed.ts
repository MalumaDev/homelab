// The data the load measure runs on (S10 step 1, NFR-001 to NFR-004), written into an empty data directory
// before the image starts on it: members signed in, one shared collection, 10,000 documents of about 300 made-up
// words per time the reference load, indexed, and empty documents for real-time editing. Synthetic only (§9).
// `node packages/server/measure/seed.ts <data dir> <scale> <edited documents>`; `make measure` runs it.
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { indexPending } from '../src/search/search-index.ts'
import { migrate, openDatabase } from '../src/storage/database.ts'
import { migrations } from '../src/storage/migrations/index.ts'

// Ids and session tokens the measure computes again rather than reads back.
export const documentId = (index: number): string =>
  `00000000-0000-4000-8000-${index.toString(16).padStart(12, '0')}`
export const editedId = (index: number): string =>
  `00000000-0000-4000-9000-${index.toString(16).padStart(12, '0')}`
export const sessionToken = (index: number): string => `measure-session-${String(index)}`
export const members = (scale: number): number => 20 * scale
export const documents = (scale: number): number => 10_000 * scale

// A fixed sequence of numbers, so that every run writes the same documents and asks the same things.
export const sequence = (seed: number) => {
  let state = seed
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2 ** 31
    return state / 2 ** 31
  }
}
const syllables = [
  'ba',
  'ce',
  'di',
  'fo',
  'gu',
  'la',
  'me',
  'ni',
  'po',
  'ru',
  'sa',
  'te',
  'vi',
  'zo',
]
const random = sequence(7)
// 5,000 made-up words, chosen a few often and most rarely (Zipf), as words are in real text.
export const vocabulary = Array.from({ length: 5000 }, () =>
  Array.from(
    { length: 2 + Math.floor(random() * 3) },
    () => syllables[Math.floor(random() * syllables.length)] ?? '',
  ).join(''),
)
const harmonic = vocabulary.reduce((sum, _, rank) => sum + 1 / (rank + 1), 0)
export const word = (next: () => number): string => {
  let left = next() * harmonic
  for (const [rank, each] of vocabulary.entries()) {
    left -= 1 / (rank + 1)
    if (left <= 0) return each
  }
  return vocabulary[0] ?? ''
}
const words = (count: number): string => Array.from({ length: count }, () => word(random)).join(' ')

const seed = async (dataDir: string, scale: number, edited: number): Promise<void> => {
  const db = openDatabase(join(dataDir, 'homelab.db'))
  await migrate(db, migrations)
  const now = new Date().toISOString()
  const expires = new Date(Date.now() + 7 * 24 * 3_600_000).toISOString()
  const groups = JSON.stringify(['staff', 'editors'])
  await db.transaction().execute(async (trx) => {
    for (let index = 0; index < members(scale); index++) {
      const id = `measure-member-${String(index)}`
      await trx
        .insertInto('members')
        .values({
          id,
          subject: id,
          display_name: `Member ${String(index)}`,
          groups,
          created_at: now,
          last_sign_in_at: now,
        })
        .execute()
      await trx
        .insertInto('sessions')
        .values({
          token_hash: createHash('sha256').update(sessionToken(index)).digest('hex'),
          member_id: id,
          groups,
          created_at: now,
          expires_at: expires,
        })
        .execute()
    }
    await trx
      .insertInto('collections')
      .values({
        id: 'measure',
        name: 'Measure',
        kind: 'shared',
        storage: 'database',
        created_at: now,
      })
      .execute()
    await trx
      .insertInto('permissions')
      .values([
        {
          id: 'measure-read',
          collection_id: 'measure',
          document_id: null,
          right: 'read',
          subject_kind: 'group',
          subject: 'staff',
        },
        {
          id: 'measure-edit',
          collection_id: 'measure',
          document_id: null,
          right: 'edit',
          subject_kind: 'group',
          subject: 'editors',
        },
      ])
      .execute()
    const row = (id: string, title: string, body: string, parent: string | null) => ({
      id,
      collection_id: 'measure',
      parent_id: parent,
      title,
      body,
      content: null,
      created_at: now,
      updated_at: now,
      created_by: 'measure-member-0',
    })
    for (let start = 0; start < documents(scale); start += 500) {
      const rows = Array.from({ length: Math.min(500, documents(scale) - start) }, (_, offset) => {
        const index = start + offset
        // One in ten under an earlier document.
        const parent = index % 10 === 5 ? documentId(Math.floor(random() * index)) : null
        return row(
          documentId(index),
          words(2 + Math.floor(random() * 4)),
          words(250 + Math.floor(random() * 100)),
          parent,
        )
      })
      await trx.insertInto('documents').values(rows).execute()
    }
    for (let index = 0; index < edited; index++) {
      await trx
        .insertInto('documents')
        .values(row(editedId(index), `Edited ${String(index)}`, '', null))
        .execute()
    }
  })
  const started = performance.now()
  await indexPending(db)
  console.info(
    `seeded ${String(members(scale))} members, ${String(documents(scale))} documents (indexed in ${String(Math.round((performance.now() - started) / 1000))} s), ${String(edited)} to edit`,
  )
  await db.destroy()
}

if (import.meta.main) {
  const [dataDir = '/data', scale = '1', edited = '10'] = process.argv.slice(2)
  await seed(dataDir, Number(scale), Number(edited))
}
