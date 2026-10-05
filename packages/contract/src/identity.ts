// Who is signed in (FR-A-03, FR-A-06).
import { z } from 'zod'

export const me = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().nullable(),
  isAdmin: z.boolean(),
})

export type Me = z.infer<typeof me>
