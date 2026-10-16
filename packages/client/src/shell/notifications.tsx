// The member's notifications (FR-E-09): read on opening, when the window comes back into focus and every
// minute; one or all marked read. A container (frontend.md §2).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client.ts'
import { NotificationsMenu } from '../views/notifications.tsx'
import { countEvery, notificationsKey as key } from '../views/notifications-data.ts'

export const Notifications = () => {
  const queryClient = useQueryClient()
  const list = useQuery({
    queryKey: key,
    queryFn: api.notifications,
    refetchInterval: countEvery,
    refetchOnWindowFocus: true,
  })
  const changed = async () => queryClient.invalidateQueries({ queryKey: key })
  const read = useMutation({ mutationFn: api.readNotification, onSuccess: changed })
  const readAll = useMutation({ mutationFn: api.readAllNotifications, onSuccess: changed })
  return (
    <NotificationsMenu
      list={list.data}
      now={new Date(list.dataUpdatedAt)}
      onRead={(id) => {
        read.mutate(id)
      }}
      onReadAll={() => {
        readAll.mutate()
      }}
    />
  )
}
