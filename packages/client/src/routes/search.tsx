// The search screen (FR-F-01 to FR-F-04): what is asked kept in the address, so that it is linked, reloaded and
// gone back to; the results of the last words kept while the next load. A container (frontend.md §2).
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { ApiError } from '../api/api.ts'
import { api } from '../api/client.ts'
import { ErrorNotice } from '../ui/feedback.tsx'
import { searchQueryOf } from '../views/search-data.ts'
import { SearchPage, type SearchAsked } from '../views/search.tsx'

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value !== '' ? value : undefined

const SearchRoute = () => {
  const asked = Route.useSearch()
  const navigate = Route.useNavigate()
  const collections = useQuery({ queryKey: ['collections'], queryFn: api.collections })
  const tags = useQuery({ queryKey: ['tags'], queryFn: api.tags })
  const anything =
    asked.words.trim() !== '' ||
    asked.collection !== undefined ||
    asked.tag !== undefined ||
    asked.mine
  const found = useQuery({
    queryKey: ['search', asked],
    queryFn: async () => api.search(searchQueryOf(asked)),
    enabled: anything,
    placeholderData: keepPreviousData,
  })
  // A request the server answered is an error; one that never reached it means the connection is gone.
  const offline = found.isError && !(found.error instanceof ApiError)
  if (found.isError && !offline) return <ErrorNotice error={found.error} />
  return (
    <SearchPage
      asked={asked}
      collections={(collections.data?.collections ?? []).map(({ id, name }) => ({ id, name }))}
      tags={(tags.data?.tags ?? []).map((tag) => tag.name)}
      results={anything ? found.data?.results : undefined}
      offline={offline}
      now={new Date(found.dataUpdatedAt)}
      onAsk={(next) => {
        void navigate({ search: next, replace: true })
      }}
    />
  )
}

export const Route = createFileRoute('/search')({
  validateSearch: (search: Readonly<Record<string, unknown>>): SearchAsked => {
    const collection = text(search['collection'])
    const tag = text(search['tag'])
    return {
      words: text(search['words']) ?? '',
      ...(collection === undefined ? {} : { collection }),
      ...(tag === undefined ? {} : { tag }),
      mine: search['mine'] === true || search['mine'] === 'true',
    }
  },
  component: SearchRoute,
})
