import type { SearchQuery } from '@homelab/contract/search'
import type { SearchAsked } from './search.tsx'

// Values the search screen needs that are not words of the interface (frontend.md: the translation lint checks
// every word of the views).

// What the member asks for, as the server reads it.
export const searchQueryOf = ({ words, collection, tag, mine }: SearchAsked): SearchQuery => ({
  words,
  ...(collection === undefined ? {} : { collection }),
  ...(tag === undefined ? {} : { tag }),
  mine: mine ? 'true' : 'false',
})
