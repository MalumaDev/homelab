// Search (components.md `search`; FR-F-01 to FR-F-04; decision-4, decision-27). One query finds the documents of
// the collections the member may open that match the words and the filters, the most relevant first (BM25, the
// title above the tags above the text); then the one access rule narrows them (components.md rule 2), as every
// list does, leaving out what the member may not read and what is in the trash; each result gets a passage of
// its text with the words found marked.
import { errorResponse } from '@homelab/contract/errors'
import {
  searchQuery,
  searchResults,
  type PassagePiece,
  type SearchResult,
} from '@homelab/contract/search'
import type { FastifyRequest } from 'fastify'
import { sql, type Kysely } from 'kysely'
import { placesOf, readableCollections } from '../access/places.ts'
import { rightsAt } from '../access/rights.ts'
import type { App } from '../app.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'
import { folded, stemOf, stemsOf, wordPattern, type Stems } from './words.ts'

const shown = 50
const chunk = 200
const before = 8
const after = 24

// Each word a match of its Italian stem in the Italian columns or of its English one in the English columns.
const matching = (terms: readonly Stems[]): string =>
  terms
    .map(
      ({ it, en }) =>
        `({title_it text_it tags_it} : "${it.replaceAll('"', '""')}" OR {title_en text_en tags_en} : "${en.replaceAll('"', '""')}")`,
    )
    .join(' AND ')

// A text's words, where each starts and ends.
const wordsOf = (text: string) =>
  [...text.matchAll(wordPattern)].map((match) => ({
    word: match[0],
    start: match.index,
    end: match.index + match[0].length,
  }))
type Word = Readonly<ReturnType<typeof wordsOf>[number]>

// Whether a word is one of the words searched, its stems compared.
const searched = (terms: readonly Stems[]) => {
  const italian = new Set(terms.map((term) => term.it))
  const english = new Set(terms.map((term) => term.en))
  return (word: string): boolean => {
    if (terms.length === 0) return false
    const stems = stemOf(word)
    return italian.has(stems.it) || english.has(stems.en)
  }
}

// The text from start to end as pieces, its found words marked.
const piecesOf = (
  text: string,
  words: readonly Word[],
  found: (word: string) => boolean,
  start: number,
  end: number,
): PassagePiece[] => {
  const pieces: PassagePiece[] = []
  let at = start
  const add = (piece: string, marked: boolean) => {
    if (piece === '') return
    const last = pieces.at(-1)
    if (last?.marked === marked) pieces[pieces.length - 1] = { text: last.text + piece, marked }
    else pieces.push({ text: piece, marked })
  }
  for (const word of words) {
    add(text.slice(at, word.start), false)
    add(text.slice(word.start, word.end), found(word.word))
    at = word.end
  }
  add(text.slice(at, end), false)
  return pieces
}

// A title whole, its found words marked.
export const markedOf = (text: string, terms: readonly Stems[]): PassagePiece[] =>
  piecesOf(text, wordsOf(text), searched(terms), 0, text.length)

// A passage of the text around the first word found, its found words marked; the text's start when none is.
// Only the words up to the first found, and those shown, are stemmed: a text may be long.
export const passageOf = (text: string, terms: readonly Stems[]): PassagePiece[] => {
  const words = wordsOf(text)
  const found = searched(terms)
  const first = Math.max(
    words.findIndex((word) => found(word.word)),
    0,
  )
  const shownWords = words.slice(Math.max(first - before, 0), first + after)
  return piecesOf(text, shownWords, found, shownWords[0]?.start ?? 0, shownWords.at(-1)?.end ?? 0)
}

export const registerSearch = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
): void => {
  app.get(
    '/api/search',
    {
      schema: {
        querystring: searchQuery,
        response: { 200: searchResults, default: errorResponse },
      },
    },
    async (request, _reply) => {
      const member = await authenticate(request)
      const { words = '', title = '', collection, tag, mine } = request.query
      const terms = stemsOf(words)
      const part = folded(title.trim())
      if (
        terms.length === 0 &&
        part === '' &&
        collection === undefined &&
        tag === undefined &&
        mine !== 'true'
      )
        return { results: [] }
      const collections = (await readableCollections(db, member)).map((each) => each.id)
      let query = db
        .selectFrom('documents')
        .innerJoin('collections', 'collections.id', 'documents.collection_id')
        .select([
          'documents.id',
          'documents.title',
          'documents.updated_at',
          'collections.id as collection_id',
          'collections.name as collection_name',
        ])
        .where('documents.collection_id', 'in', collections.length === 0 ? [''] : collections)
        .where('documents.template', '=', 0)
      if (collection !== undefined) query = query.where('documents.collection_id', '=', collection)
      if (mine === 'true') query = query.where('documents.created_by', '=', member.id)
      if (tag !== undefined)
        query = query.where('documents.id', 'in', (inner) =>
          inner
            .selectFrom('document_tags')
            .select('document_id')
            .where('tag', '=', tag.trim().toLowerCase()),
        )
      const matched =
        terms.length === 0
          ? await query.orderBy('documents.updated_at', 'desc').execute()
          : await query
              .innerJoin('search_index', 'search_index.document_id', 'documents.id')
              .where(sql<boolean>`search_index match ${matching(terms)}`)
              .orderBy(sql`bm25(search_index, 0, 0, 10, 10, 1, 1, 5, 5)`)
              .execute()
      // Part of a title (the palette, FR-F-08): those starting with it first, the order otherwise kept.
      // ponytail: every title of the collections opened is compared here; a folded title column in SQL
      // if NFR-002's measurement finds it slow.
      const starts = (row: Readonly<{ title: string }>) => folded(row.title).startsWith(part)
      const rows =
        part === ''
          ? matched
          : matched
              .filter((row) => folded(row.title).includes(part))
              .toSorted((a, b) => Number(!starts(a)) - Number(!starts(b)))
      // The access rule asked of the matches in their order, a chunk at a time, until enough are shown.
      const found: { row: (typeof rows)[number]; archived: boolean }[] = []
      for (let at = 0; at < rows.length && found.length < shown; at += chunk) {
        const some = rows.slice(at, at + chunk)
        const places = await placesOf(
          db,
          some.map((row) => row.id),
        )
        for (const row of some) {
          const place = places.get(row.id)
          if (place !== undefined && place.status !== 'trashed' && rightsAt(member, place).read)
            found.push({ row, archived: place.status === 'archived' })
        }
      }
      found.splice(shown)
      // The text, as indexed, only of those shown: a common word can match thousands.
      const texts = new Map(
        found.length === 0
          ? []
          : (
              await db
                .selectFrom('search_keys')
                .innerJoin('search_index', (join) =>
                  join.on(sql`search_index.rowid`, '=', sql.ref('search_keys.key')),
                )
                .select(['search_keys.document_id', 'search_index.text'])
                .where(
                  'search_keys.document_id',
                  'in',
                  found.map(({ row }) => row.id),
                )
                .execute()
            ).map((row) => [row.document_id, row.text ?? '']),
      )
      const results: SearchResult[] = found.map(({ row, archived }) => ({
        id: row.id,
        title: row.title,
        titleMarked: markedOf(row.title, terms),
        collection: { id: row.collection_id, name: row.collection_name },
        updatedAt: row.updated_at,
        archived,
        passage: passageOf(texts.get(row.id) ?? '', terms),
      }))
      return { results }
    },
  )
}
