// The search screen as the agreed prototype shows it (FR-F-01 to FR-F-04): words searched as typed, a
// collection, a tag and "created by me" to narrow them or to list documents alone, each result's title,
// collection, date and passage with the words found marked. A view: it receives what is there and reports
// what the member asks for.
import { plural } from '@lingui/core/macro'
import type { PassagePiece, SearchResult } from '@homelab/contract/search'
import { Trans, useLingui } from '@lingui/react/macro'
import { Archive, CloudOff, Search, User } from 'lucide-react'
import { Link, ToggleButton } from 'react-aria-components'
import { control } from '../ui/styles.ts'
import { EmojiText } from '../ui/emoji-text.tsx'
import { timeAgo } from './notifications-data.ts'
import { documentHref } from './sharing-data.ts'

// What the member asks for: the words, and the filters chosen.
export interface SearchAsked {
  readonly words: string
  readonly collection?: string
  readonly tag?: string
  readonly mine: boolean
}

interface SearchPageProps {
  readonly asked: SearchAsked
  readonly collections: readonly { readonly id: string; readonly name: string }[]
  readonly tags: readonly string[]
  // The results of what was asked; undefined before anything is asked, or while it loads.
  readonly results: readonly SearchResult[] | undefined
  readonly offline: boolean
  readonly now: Date
  readonly onAsk: (asked: SearchAsked) => void
}

const Marked = ({ pieces }: { readonly pieces: readonly PassagePiece[] }) =>
  pieces.map((piece, at) =>
    piece.marked ? (
      <mark key={at} className="rounded-[2px] bg-warning px-0.5 text-inherit">
        {piece.text}
      </mark>
    ) : (
      <EmojiText key={at} text={piece.text} />
    ),
  )

// A filter set to "" is no filter.
const tidy = ({ words, collection, tag, mine }: SearchAsked): SearchAsked => ({
  words,
  ...(collection === undefined || collection === '' ? {} : { collection }),
  ...(tag === undefined || tag === '' ? {} : { tag }),
  mine,
})

export const SearchPage = ({
  asked,
  collections,
  tags,
  results,
  offline,
  now,
  onAsk,
}: SearchPageProps) => {
  const { t, i18n } = useLingui()
  const { words, collection, tag, mine } = asked
  const ask = (change: Partial<SearchAsked>) => {
    onAsk(tidy({ ...asked, ...change }))
  }
  const anything = words.trim() !== '' || collection !== undefined || tag !== undefined || mine
  return (
    <section className="grid max-w-[52rem] gap-4">
      <h1 className="sr-only">
        <Trans>Search</Trans>
      </h1>
      <search className="flex min-h-12 items-center gap-2.5 rounded-panel border border-control bg-raised px-3.5 focus-within:ring-2 focus-within:ring-accent focus-within:ring-offset-2">
        <Search size={18} aria-hidden className="shrink-0 text-muted" />
        <input
          type="search"
          value={words}
          onChange={(event) => {
            ask({ words: event.target.value })
          }}
          aria-label={t`Search every document you may read`}
          placeholder={t`Search every document you may read`}
          autoComplete="off"
          className="min-h-11 min-w-0 flex-1 bg-transparent text-[17px] text-ink outline-none"
        />
      </search>
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={collection ?? ''}
          onChange={(event) => {
            ask({ collection: event.target.value })
          }}
          aria-label={t`Collection`}
          className={`${control} max-w-full`}
        >
          <option value="">{t`All collections`}</option>
          {collections.map((each) => (
            <option key={each.id} value={each.id}>
              {each.name}
            </option>
          ))}
        </select>
        <select
          value={tag ?? ''}
          onChange={(event) => {
            ask({ tag: event.target.value })
          }}
          aria-label={t`Tag`}
          className={`${control} max-w-full`}
        >
          <option value="">{t`Any tag`}</option>
          {tags.map((each) => (
            <option key={each} value={each}>
              {each}
            </option>
          ))}
        </select>
        <ToggleButton
          isSelected={mine}
          onChange={(selected) => {
            ask({ mine: selected })
          }}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-control bg-raised px-3 text-[14px] text-ink outline-none aria-pressed:border-accent aria-pressed:bg-selection aria-pressed:font-semibold focus-visible:ring-2 focus-visible:ring-accent"
        >
          <User size={16} aria-hidden />
          <Trans>Created by me</Trans>
        </ToggleButton>
      </div>
      {offline ? (
        <div className="flex gap-2 rounded-panel border border-line bg-sunken p-3 text-[14px]">
          <CloudOff size={18} aria-hidden className="mt-0.5 shrink-0 text-muted" />
          <Trans>
            Search needs the connection. Documents available offline still open from the tree.
          </Trans>
        </div>
      ) : !anything ? (
        <p className="text-muted">
          <Trans>
            Type words to search the titles, text and tags of every document you may read. Filters
            alone list documents.
          </Trans>
        </p>
      ) : results === undefined ? null : (
        <>
          <output className="text-[13px] text-muted">
            {plural(results.length, { one: '# result', other: '# results' })}
          </output>
          {results.length === 0 ? (
            <p className="text-muted">
              <Trans>
                Nothing found for “{words}”. Search ignores case and accents and finds other forms
                of a word; try fewer words or remove a filter.
              </Trans>
            </p>
          ) : (
            <ol className="grid gap-1">
              {results.map((result) => {
                const changed = timeAgo(result.updatedAt, i18n.locale, now)
                return (
                  <li
                    key={result.id}
                    className="grid gap-1 rounded-control px-2.5 py-3 hover:bg-sunken"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={documentHref(result.id)}
                        className="text-[16px] font-semibold text-ink outline-none hover:text-accent hover:underline focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <Marked pieces={result.titleMarked} />
                      </Link>
                      {result.archived ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sunken px-2 text-[12px] text-muted">
                          <Archive size={12} aria-hidden />
                          <Trans>Archived</Trans>
                        </span>
                      ) : null}
                    </div>
                    <p className="text-[13px] text-muted">
                      {result.collection.name} · <Trans>changed {changed}</Trans>
                    </p>
                    {result.passage.length === 0 ? null : (
                      <p className="text-[14px] text-ink">
                        <Marked pieces={result.passage} />
                      </p>
                    )}
                  </li>
                )
              })}
            </ol>
          )}
        </>
      )}
    </section>
  )
}
