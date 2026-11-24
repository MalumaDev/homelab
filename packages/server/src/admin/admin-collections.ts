// The shared collections for administrators (interfaces.md `admin-collections`; FR-G-12): each with its storage, its
// collection administrators and its active documents. Renamed and given roles through the routes a collection's page
// uses (`content`, `roles`), which let the system's administrators do it.
import { adminCollections } from '@homelab/contract/admin-collections'
import { errorResponse } from '@homelab/contract/errors'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import { grantViews } from '../access/roles.ts'
import { httpError, type App } from '../app.ts'
import type { Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'

export const registerAdminCollections = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
): void => {
  app.get(
    '/api/admin/collections',
    { schema: { response: { 200: adminCollections, default: errorResponse } } },
    async (request, _reply) => {
      const viewer = await authenticate(request)
      if (!viewer.isAdmin) throw httpError(403, 'only an administrator lists the collections')
      const rows = await db
        .selectFrom('collections')
        .leftJoin('documents', (join) =>
          join
            .onRef('documents.collection_id', '=', 'collections.id')
            .on('documents.status', '=', 'active')
            .on('documents.template', '=', 0),
        )
        .select(({ fn }) => [
          'collections.id',
          'collections.name',
          'collections.storage',
          fn.count<number>('documents.id').as('documents'),
        ])
        .where('collections.kind', '=', 'shared')
        .groupBy('collections.id')
        .orderBy('collections.name')
        .execute()
      const collections = []
      for (const row of rows)
        collections.push({
          id: row.id,
          name: row.name,
          storage: row.storage === 'git' ? ('git' as const) : ('database' as const),
          admins: (await grantViews(db, row.id, null))
            .filter((grant) => grant.right === 'admin')
            .map((grant) => grant.subject),
          documents: row.documents,
        })
      return { collections }
    },
  )
}
