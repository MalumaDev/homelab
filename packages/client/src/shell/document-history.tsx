// A document's history opened from its actions' menu (FR-D-03 to FR-D-05): the versions read when it opens, the two
// compared read one at a time and their difference made here, a version restored by an editor outside the
// trash. A container (frontend.md §2).
import type { DocumentView } from '@homelab/contract/content'
import { documentChanges } from '@homelab/editor-schema/diff'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../api/client.ts'
import { HistoryDialog } from '../views/history.tsx'
import { statuses } from './tree-data.ts'

export const DocumentHistoryDialog = ({
  document,
  isOpen,
  onClose,
}: {
  readonly document: DocumentView
  readonly isOpen: boolean
  readonly onClose: () => void
}) => {
  const queryClient = useQueryClient()
  // The two versions compared, once the member chooses; before, the one before the current and the current.
  const [pair, setPair] = useState<{ readonly from: number; readonly to: number }>()
  const [restored, setRestored] = useState<{ readonly from: number; readonly as: number }>()
  // ponytail: the newest 200 versions; older ones a page at a time (`before`) when a history grows past them.
  const list = useQuery({
    queryKey: ['versions', document.id],
    queryFn: async () => api.versions(document.id),
    enabled: isOpen,
  })
  const versions = list.data?.versions ?? []
  const current = versions[0]?.number ?? 0
  const from = pair?.from ?? versions[1]?.number ?? current
  const to = pair?.to ?? current
  const idOf = (number: number) => versions.find((each) => each.number === number)?.id ?? ''
  // The older of the two is what the difference starts from.
  const [older, newer] = from <= to ? [from, to] : [to, from]
  const read = (number: number) => ({
    queryKey: ['version', idOf(number)],
    queryFn: async () => api.version(idOf(number)),
    enabled: isOpen && idOf(number) !== '',
  })
  const before = useQuery(read(older))
  const after = useQuery(read(newer))
  const restore = useMutation({
    mutationFn: async (number: number) => api.restoreVersion(idOf(number)),
    onSuccess: async (made, number) => {
      setRestored({ from: number, as: made.number })
      setPair({ from: made.number - 1, to: made.number })
      await queryClient.invalidateQueries({ queryKey: ['versions', document.id] })
      await queryClient.invalidateQueries({ queryKey: ['document', document.id] })
    },
  })
  return (
    <HistoryDialog
      title={document.title}
      isOpen={isOpen}
      onClose={() => {
        onClose()
        setPair(undefined)
        setRestored(undefined)
        restore.reset()
      }}
      versions={versions}
      from={from}
      to={to}
      onCompare={(chosenFrom, chosenTo) => {
        setPair({ from: chosenFrom, to: chosenTo })
        setRestored(undefined)
        restore.reset()
      }}
      changes={
        before.data === undefined || after.data === undefined
          ? undefined
          : documentChanges(before.data.content, after.data.content)
      }
      editable={document.editable && document.status !== statuses.trashed}
      restoring={restore.isPending}
      failed={restore.isError}
      restored={restored}
      onRestore={(number) => {
        restore.mutate(number)
      }}
    />
  )
}
