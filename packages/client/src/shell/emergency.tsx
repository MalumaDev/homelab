// An administrator's emergency access as it lasts (FR-A-20): the collections in it, a clock that ticks each half
// minute, ending one now, and the queries it changes once it ends; the banner above every page. A container
// (frontend.md §2).
import type { PersonalCollection } from '@homelab/contract/admin-emergency'
import { useLingui } from '@lingui/react/macro'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { api } from '../api/client.ts'
import { EmergencyLine } from '../views/admin-personal.tsx'
import { inEmergency, personalCollectionsKey } from '../views/admin-personal-data.ts'

export const useEmergency = (isAdmin: boolean) => {
  const queryClient = useQueryClient()
  const listed = useQuery({
    queryKey: personalCollectionsKey,
    queryFn: api.personalCollections,
    enabled: isAdmin,
  })
  const [now, setNow] = useState(() => new Date())
  const open = (listed.data?.collections ?? []).filter((each) => inEmergency(each, now))
  const lasting = open.length > 0
  useEffect(() => {
    if (!lasting) return undefined
    const timer = setInterval(() => {
      setNow(new Date())
    }, 30_000)
    return () => {
      clearInterval(timer)
    }
  }, [lasting])
  // Once one ends, by the clock or by hand, what the member may read changes everywhere.
  const [count, setCount] = useState(open.length)
  if (count !== open.length) {
    setCount(open.length)
    if (open.length < count) void queryClient.invalidateQueries()
  }
  const end = (collection: PersonalCollection) => {
    void api.endEmergency(collection.id).then(async () => queryClient.invalidateQueries())
  }
  return { listed, open, now, end }
}

export const EmergencyBanner = ({ isAdmin }: { readonly isAdmin: boolean }) => {
  const { t } = useLingui()
  const { open, now, end } = useEmergency(isAdmin)
  if (open.length === 0) return null
  return (
    <section
      aria-label={t`Emergency access`}
      className="grid gap-2 border-b border-danger bg-warning px-4 py-2 print:hidden"
    >
      {open.map((each) => (
        <EmergencyLine key={each.id} collection={each} now={now} onEnd={end} />
      ))}
    </section>
  )
}
