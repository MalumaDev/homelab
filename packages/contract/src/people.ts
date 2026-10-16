// A person's card (FR-E-15): name, e-mail, groups as they last signed in, and their role in the collection the
// viewer is in, when the viewer may read it. Agents arrive with S8.
import { z } from 'zod'

export const peopleQuery = z.object({ collection: z.string().optional() })

export const personCard = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().nullable(),
  groups: z.array(z.string()).readonly(),
  // None where the viewer may not read the collection, or the person has no role in it.
  role: z.enum(['owner', 'admin', 'writer', 'reader']).nullable(),
})

export type PersonCard = z.infer<typeof personCard>
