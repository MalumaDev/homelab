// Members and their groups for administrators (interfaces.md `admin-members`; FR-G-11): each member with the groups
// the provider last reported and their last sign-in, and each group with its members. Read only: groups are
// managed at the provider.
import { adminMembers } from '@homelab/contract/admin-members'
import { errorResponse } from '@homelab/contract/errors'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import { httpError, type App } from '../app.ts'
import { storedGroups, type Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'

export const registerAdminMembers = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  adminGroup: string,
  now: () => Date,
): void => {
  app.get(
    '/api/admin/members',
    { schema: { response: { 200: adminMembers, default: errorResponse } } },
    async (request, _reply) => {
      const viewer = await authenticate(request)
      if (!viewer.isAdmin) throw httpError(403, 'only an administrator lists the members')
      const rows = await db
        .selectFrom('members')
        .leftJoin('local_accounts', 'local_accounts.member_id', 'members.id')
        .select([
          'members.id',
          'members.display_name',
          'members.email',
          'members.groups',
          'members.last_sign_in_at',
          'local_accounts.username',
          'local_accounts.disabled_at',
          'local_accounts.paused_until',
        ])
        .orderBy('members.display_name')
        .execute()
      const members = rows.map((row) => {
        const groups = storedGroups(row.groups)
        return {
          id: row.id,
          name: row.display_name,
          email: row.email,
          groups,
          lastSignInAt: row.last_sign_in_at,
          isAdmin: groups.includes(adminGroup),
          account:
            row.username === null
              ? null
              : {
                  username: row.username,
                  disabled: row.disabled_at !== null,
                  paused: row.paused_until !== null && row.paused_until > now().toISOString(),
                },
        }
      })
      const byGroup = new Map<string, string[]>()
      for (const member of members)
        for (const group of member.groups)
          byGroup.set(group, [...(byGroup.get(group) ?? []), member.name])
      const groups = [...byGroup]
        .toSorted(([a], [b]) => a.localeCompare(b))
        .map(([name, names]) => ({ name, members: names }))
      return { members, groups }
    },
  )
}
