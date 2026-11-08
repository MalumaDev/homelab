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
import { contentOf } from '../content/document-content.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'
import { documentText } from './document-text.ts'
import { folded, stemOf, stemsOf, wordPattern, type Stems } from './words.ts'

const shown = 50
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

// A text's words, each marked if it is one of the words searched.
const wordsOf = (text: string, terms: readonly Stems[]) => {
  const italian = new Set(terms.map((term) => term.it))
  const english = new Set(terms.map((term) => term.en))
  return [...text.matchAll(wordPattern)].map((match) => {
    const stems = stemOf(match[0])
    return {
      start: match.index,
      end: match.index + match[0].length,
      found: italian.has(stems.it) || english.has(stems.en),
    }
  })
}

// The text from start to end as pieces, its found words marked.
const piecesOf = (
  text: string,
  words: readonly Readonly<ReturnType<typeof wordsOf>[number]>[],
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
    add(text.slice(word.start, word.end), word.found)
    at = word.end
  }
  add(text.slice(at, end), false)
  return pieces
}

// A title whole, its found words marked.
export const markedOf = (text: string, terms: readonly Stems[]): PassagePiece[] =>
  piecesOf(text, wordsOf(text, terms), 0, text.length)

// A passage of the text around the first word found, its found words marked; the text's start when none is.
export const passageOf = (text: string, terms: readonly Stems[]): PassagePiece[] => {
  const words = wordsOf(text, terms)
  const first = Math.max(
    words.findIndex((word) => word.found),
    0,
  )
  const shownWords = words.slice(Math.max(first - before, 0), first + after)
  return piecesOf(text, shownWords, shownWords[0]?.start ?? 0, shownWords.at(-1)?.end ?? 0)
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
              .orderBy(sql`bm25(search_index, 0, 10, 10, 1, 1, 5, 5)`)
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
      const places = await placesOf(
        db,
        rows.map((row) => row.id),
      )
      const found = rows
        .flatMap((row) => {
          const place = places.get(row.id)
          return place === undefined || place.status === 'trashed' || !rightsAt(member, place).read
            ? []
            : [{ row, archived: place.status === 'archived' }]
        })
        .slice(0, shown)
      // The text only of those shown: a common word can match thousands.
      const texts = new Map(
        found.length === 0
          ? []
          : (
              await db
                .selectFrom('documents')
                .select(['id', 'content', 'body'])
                .where(
                  'id',
                  'in',
                  found.map(({ row }) => row.id),
                )
                .execute()
            ).map((row) => [row.id, documentText(contentOf(row, () => undefined))]),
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
