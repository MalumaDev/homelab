import { randomUUID } from 'node:crypto'
import { expect, test } from 'vitest'
import { field } from '../test/app.ts'
import { team } from '../test/team.ts'
import { indexPending } from './search-index.ts'

const documents = 10_000
const searchers = 5
// Ten minutes, as AC-NFR-002-1 asks, when measured on purpose; a short run on every `make verify`.
const seconds = Number(process.env['NFR_002_SECONDS'] ?? '10')

// A fixed sequence of numbers, so that every run writes the same documents and asks the same searches.
const sequence = (seed: number) => {
  let state = seed
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2 ** 31
    return state / 2 ** 31
  }
}

// 5,000 made-up words, each of two to four syllables; chosen as words are in real text, a few often and most
// rarely (Zipf), so that a common word matches thousands of documents and a rare one a handful.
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
const vocabulary = Array.from({ length: 5000 }, () =>
  Array.from(
    { length: 2 + Math.floor(random() * 3) },
    () => syllables[Math.floor(random() * syllables.length)] ?? '',
  ).join(''),
)
const harmonic = vocabulary.reduce((sum, _, rank) => sum + 1 / (rank + 1), 0)
const word = (): string => {
  let left = random() * harmonic
  for (const [rank, each] of vocabulary.entries()) {
    left -= 1 / (rank + 1)
    if (left <= 0) return each
  }
  return vocabulary[0] ?? ''
}
const words = (count: number): string => Array.from({ length: count }, word).join(' ')

// One search: words (60%), part of a title as the palette asks (30%), or a word and "created by me" (10%).
const asks = (): string => {
  const kind = random()
  if (kind < 0.6) return `words=${encodeURIComponent(words(1 + Math.floor(random() * 3)))}`
  if (kind < 0.9) return `title=${encodeURIComponent(word().slice(0, 3))}`
  return `words=${encodeURIComponent(word())}&mine=true`
}

const percentile = (values: readonly number[], share: number): number => {
  const sorted = values.toSorted((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))] ?? 0
}

// NFR-002 at the reference load (CON-008: 20 people, 5 at the same time): 10,000 documents of about 300 words,
// one in ten under another, some under a document the reader may not read; 5 members searching at once, each
// asking again as soon as answered, by one to three words, by part of a title as the palette does, or by
// words and a filter; every answer timed from the request to the whole response.
test(
  'AC-NFR-002-1 at the reference load, 95% of searches return their results within a second',
  async () => {
    const { as, call, db, open, secret, team: collection } = await team()
    const writer = await db
      .selectFrom('members')
      .select('id')
      .where('subject', '=', 'sub-writer')
      .executeTakeFirstOrThrow()
    const ids: string[] = [open, secret]
    const now = new Date().toISOString()
    // Twenty tags, one document in three tagged.
    const tags = vocabulary.slice(100, 120)
    await db.transaction().execute(async (trx) => {
      await trx
        .insertInto('tags')
        .values(tags.map((name) => ({ name, hue: 'blue' })))
        .execute()
      for (let start = 0; start < documents; start += 500) {
        const rows = Array.from({ length: Math.min(500, documents - start) }, (_, offset) => {
          const index = start + offset
          const id = randomUUID()
          const parent = index % 10 === 0 ? (ids[Math.floor(random() * ids.length)] ?? null) : null
          ids.push(id)
          return {
            id,
            collection_id: collection,
            parent_id: parent,
            title: words(2 + Math.floor(random() * 4)),
            body: words(250 + Math.floor(random() * 100)),
            content: null,
            created_at: now,
            updated_at: now,
            created_by: writer.id,
          }
        })
        await trx.insertInto('documents').values(rows).execute()
        await trx
          .insertInto('document_tags')
          .values(
            rows
              .filter((_, at) => at % 3 === 0)
              .map((row, at) => ({ document_id: row.id, tag: tags[at % tags.length] ?? '' })),
          )
          .execute()
      }
    })
    const indexing = performance.now()
    await indexPending(db)
    const indexed = performance.now() - indexing

    const times: number[] = []
    let found = 0
    const until = performance.now() + seconds * 1000
    await Promise.all(
      Array.from({ length: searchers }, async () => {
        while (performance.now() < until) {
          const started = performance.now()
          const answer = await call(as('sub-reader'), 'GET', `/api/search?${asks()}`)
          times.push(performance.now() - started)
          expect(answer.statusCode).toBe(200)
          const results = field(answer.json(), 'results')
          if (Array.isArray(results) && results.length > 0) found++
        }
      }),
    )
    const p95 = percentile(times, 0.95)
    console.info(
      `NFR-002: ${String(documents)} documents indexed in ${indexed.toFixed(0)} ms; ${String(times.length)} searches in ${String(seconds)} s by ${String(searchers)} members, ${String(found)} with results; p50 ${percentile(times, 0.5).toFixed(0)} ms, p95 ${p95.toFixed(0)} ms, max ${Math.max(...times).toFixed(0)} ms`,
    )
    expect(found).toBeGreaterThan(times.length / 2)
    expect(p95).toBeLessThan(1000)
  },
  120_000 + seconds * 1000,
)
