// The audit for administrators (FR-D-11): the filters chosen turned into the server's, the entries read a
// page at a time, members found through the directory as the name is typed, the export's address kept with
// the filters. A container (frontend.md §2).
import type { AuditFilters } from '@homelab/contract/audit'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { ApiError } from '../api/api.ts'
import { useTeam } from '../shell/capabilities.ts'
import { api } from '../api/client.ts'
import { ErrorNotice } from '../ui/feedback.tsx'
import { AuditPage, type ShownFilters } from '../views/audit.tsx'

// A day as the member's own, from its first moment to its last in their time zone: a date field's value is
// read as midnight UTC, and its day taken back as a local one.
const midnight = (day: string, after: number): number => {
  const utc = new Date(day)
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate() + after).getTime()
}
const dayStart = (day: string): string => new Date(midnight(day, 0)).toISOString()
const dayEnd = (day: string): string => new Date(midnight(day, 1) - 1).toISOString()

const serverFilters = (shown: ShownFilters): AuditFilters => ({
  ...(shown.member === undefined ? {} : { member: shown.member.id }),
  ...(shown.agent === undefined ? {} : { agent: shown.agent }),
  ...(shown.document === undefined ? {} : { document: shown.document.id }),
  ...(shown.action === undefined ? {} : { action: shown.action }),
  ...(shown.from === undefined ? {} : { from: dayStart(shown.from) }),
  ...(shown.to === undefined ? {} : { to: dayEnd(shown.to) }),
})

const AuditRoute = () => {
  const [shown, setShown] = useState<ShownFilters>({})
  const [query, setQuery] = useState('')
  const filters = serverFilters(shown)
  const pages = useInfiniteQuery({
    queryKey: ['audit', filters],
    queryFn: async ({ pageParam }) => api.audit(filters, pageParam),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (last) => last.next ?? undefined,
  })
  const team = useTeam()
  const found = useQuery({
    queryKey: ['directory', query.trim()],
    queryFn: async () => api.directory(query.trim()),
    // Alone in the desktop app, the audit's actor is always the one person (FR-G-23).
    enabled: query.trim() !== '' && team,
  })
  const refused = pages.error instanceof ApiError && pages.error.status === 403
  if (pages.isError && !refused) return <ErrorNotice error={pages.error} />
  return (
    <AuditPage
      refused={refused}
      entries={pages.data?.pages.flatMap((page) => page.entries)}
      hasMore={pages.hasNextPage}
      loadingMore={pages.isFetchingNextPage}
      onMore={() => {
        void pages.fetchNextPage()
      }}
      filters={shown}
      onFilters={setShown}
      memberQuery={query}
      onMemberQuery={setQuery}
      membersFound={query.trim() === '' ? [] : (found.data?.members ?? [])}
      exportAddress={api.auditExportAddress(filters)}
    />
  )
}

export const Route = createFileRoute('/admin/audit')({ component: AuditRoute })
