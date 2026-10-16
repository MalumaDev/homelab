// People's cards (components.md `together`; FR-E-15): another member's name, e-mail and groups as they last signed
// in, and their role in the collection the viewer is in, told only to a viewer who may read that collection.
import { errorResponse } from '@homelab/contract/errors'
import { peopleQuery, personCard } from '@homelab/contract/people'
import type { FastifyRequest } from 'fastify'
import type { Kysely } from 'kysely'
import { z } from 'zod'
import { collectionOf } from '../access/places.ts'
import { collectionRights, roleOf } from '../access/rights.ts'
import { httpError, type App } from '../app.ts'
import { storedGroups, type Member } from '../identity/identity.ts'
import type { DB } from '../storage/database-types.ts'

const byId = z.object({ id: z.string() })

export const registerPeople = (
  app: App,
  db: Kysely<DB>,
  authenticate: (request: FastifyRequest) => Promise<Member>,
  adminGroup: string,
): void => {
  app.get(
    '/api/people/:id',
    {
      schema: {
        params: byId,
        querystring: peopleQuery,
        response: { 200: personCard, default: errorResponse },
      },
    },
    async (request, _reply) => {
      const viewer = await authenticate(request)
      const person = await db
        .selectFrom('members')
        .select(['id', 'display_name', 'email', 'groups'])
        .where('id', '=', request.params.id)
        .executeTakeFirst()
      if (person === undefined) throw httpError(404, 'no such member')
      const groups = storedGroups(person.groups)
      const who = { id: person.id, groups, isAdmin: groups.includes(adminGroup) }
      const { collection: collectionId } = request.query
      const collection =
        collectionId === undefined ? undefined : await collectionOf(db, collectionId)
      const role =
        collection === undefined ||
        !collectionRights(viewer, collection).read ||
        !collectionRights(who, collection).read
          ? null
          : roleOf(who, collection)
      return { id: person.id, name: person.display_name, email: person.email, groups, role }
    },
  )
}
