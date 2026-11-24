// The administration's members and groups (FR-G-11), read only. A container (frontend.md §2).
import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { api } from '../api/client.ts'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { AdminMembers } from '../views/admin-members.tsx'
import { adminMembersKey } from '../views/admin-members-data.ts'

const MembersRoute = () => {
  const members = useQuery({ queryKey: adminMembersKey, queryFn: api.adminMembers })
  return (
    <div className="grid max-w-5xl gap-5">
      {members.isPending ? <Loading /> : null}
      {members.isError ? <ErrorNotice error={members.error} /> : null}
      {members.data === undefined ? null : (
        <AdminMembers listed={members.data} now={new Date(members.dataUpdatedAt)} />
      )}
    </div>
  )
}

export const Route = createFileRoute('/admin/members')({ component: MembersRoute })
