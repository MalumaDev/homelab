// A git collection's mark on its page (FR-B-02, FR-G-17): bound, its details and "Check for updates now";
// otherwise the plain mark. A container.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { ApiError } from '../api/api.ts'
import { api } from '../api/client.ts'
import { GitMark } from '../ui/git-mark.tsx'
import { GitBinding } from '../views/git-binding.tsx'

// A check's outcomes, by name: words the view says, not these.
// oxlint-disable-next-line lingui/no-unlocalized-strings -- an outcome's name, never shown
const checkedOutcome = 'checked'
// oxlint-disable-next-line lingui/no-unlocalized-strings -- an outcome's name, never shown
const failedOutcome = 'failed'

export const GitBindingMark = ({
  collectionId,
  name,
}: {
  readonly collectionId: string
  readonly name: string
}) => {
  const queryClient = useQueryClient()
  const binding = useQuery({
    queryKey: ['binding', collectionId],
    queryFn: async () => api.binding(collectionId),
    retry: false,
  })
  const [wait, setWait] = useState<number>()
  const [outcome, setOutcome] = useState<'checked' | 'failed'>()
  const check = useMutation({
    mutationFn: async () => api.checkBinding(collectionId),
    onSuccess: async () => {
      setOutcome(checkedOutcome)
      await queryClient.invalidateQueries({ queryKey: ['binding', collectionId] })
      await queryClient.invalidateQueries({ queryKey: ['documents', collectionId] })
    },
    onError: (error) => {
      const left =
        error instanceof ApiError && error.status === 429 ? error.violations[0]?.limit : undefined
      if (left === undefined) setOutcome(failedOutcome)
      else setWait(left)
    },
  })
  // The wait told counts down to the moment a check may be asked again.
  useEffect(() => {
    if (wait === undefined) return undefined
    const tick = setTimeout(() => {
      setWait(wait > 1 ? wait - 1 : undefined)
    }, 1000)
    return () => {
      clearTimeout(tick)
    }
  }, [wait])
  if (binding.data === undefined) return <GitMark />
  return (
    <GitBinding
      name={name}
      binding={binding.data}
      // As of the binding read last: its times are said from then.
      now={new Date(binding.dataUpdatedAt)}
      checking={check.isPending}
      wait={wait}
      outcome={outcome}
      onCheck={() => {
        setOutcome(undefined)
        check.mutate()
      }}
    />
  )
}
