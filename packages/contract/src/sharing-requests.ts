// A personal collection made shared (FR-B-21): its owner's request as they see it, and the requests waiting for
// an administrator, with what each of the collection's invitations would become.
import { z } from 'zod'

export const sharingAnswer = z.object({ state: z.enum(['waiting', 'shared']) })

export const ownerRequest = z.discriminatedUnion('state', [
  z.object({ state: z.literal('none') }),
  z.object({ state: z.literal('waiting'), askedAt: z.string() }),
  z.object({
    state: z.literal('declined'),
    by: z.string(),
    reason: z.string().nullable(),
    answeredAt: z.string(),
  }),
])

export const sharingRequest = z
  .object({
    id: z.string(),
    collection: z.string(),
    owner: z.string(),
    askedAt: z.string(),
    becomes: z
      .array(
        z
          .object({
            name: z.string(),
            group: z.boolean(),
            role: z.enum(['reader', 'writer', 'dropped']),
          })
          .readonly(),
      )
      .readonly(),
  })
  .readonly()

export const sharingRequestList = z.object({ requests: z.array(sharingRequest).readonly() })

export const decline = z.object({ reason: z.string().trim().max(500).optional() })

export type SharingAnswer = z.infer<typeof sharingAnswer>
export type OwnerRequest = z.infer<typeof ownerRequest>
export type SharingRequest = z.infer<typeof sharingRequest>
export type SharingRequestList = z.infer<typeof sharingRequestList>
