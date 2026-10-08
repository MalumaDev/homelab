// A document's or a collection's icon (FR-B-20): one of the product's icons, by its name, with no colour
// behind it or one of the eight hues; or an emoji, where an administrator has turned them on.
import { z } from 'zod'
import { hue } from './tags.ts'

export const icon = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('symbol'),
    // A Lucide icon's name, as Lucide writes it.
    name: z
      .string()
      .max(64)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    hue: hue.nullable(),
  }),
  // One emoji of Unicode's recommended set, as text (decision-20 point 4).
  z.object({
    kind: z.literal('emoji'),
    emoji: z
      .string()
      .max(64)
      .regex(/^\p{RGI_Emoji}$/v),
  }),
])

export const iconChoice = z.object({ icon: icon.nullable() })

export type Icon = z.infer<typeof icon>
