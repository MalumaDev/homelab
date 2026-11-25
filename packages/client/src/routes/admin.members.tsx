// The administration's members and groups (FR-G-11), and the local accounts where they are on (FR-A-21, FR-A-22).
// A container (frontend.md §2).
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { api } from '../api/client.ts'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { AdminMembers } from '../views/admin-members.tsx'
import { adminMembersKey } from '../views/admin-members-data.ts'

const MembersRoute = () => {
  const members = useQuery({ queryKey: adminMembersKey, queryFn: api.adminMembers })
  const ways = useQuery({ queryKey: ['sign-in-ways'], queryFn: api.signInWays })
  const me = useQuery({ queryKey: ['me'], queryFn: api.me })
  const queryClient = useQueryClient()
  // Each change read back into the list once done.
  const then = async (asked: Promise<unknown>) => {
    await asked
    await queryClient.invalidateQueries({ queryKey: adminMembersKey })
  }
  const accounts = {
    onMake: async (account: Parameters<typeof api.makeAccount>[0]) =>
      then(api.makeAccount(account)),
    onChange: async (id: string, { name, groups }: Parameters<typeof api.changeAccount>[1]) =>
      then(api.changeAccount(id, { name, groups })),
    onDisabled: async (id: string, disabled: boolean) => then(api.disableAccount(id, disabled)),
    onTemporary: async (id: string, password: string) => then(api.temporaryPassword(id, password)),
  }
  return (
    <div className="grid max-w-5xl gap-5">
      {members.isPending ? <Loading /> : null}
      {members.isError ? <ErrorNotice error={members.error} /> : null}
      {members.data === undefined ? null : (
        <AdminMembers
          listed={members.data}
          now={new Date(members.dataUpdatedAt)}
          {...(ways.data?.password === true ? { accounts } : {})}
          {...(me.data === undefined ? {} : { selfId: me.data.id })}
        />
      )}
    </div>
  )
}

export const Route = createFileRoute('/admin/members')({ component: MembersRoute })
