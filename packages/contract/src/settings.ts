// The workspace's settings, read by every member and changed by administrators (FR-B-20: emoji icons).
import { z } from 'zod'

export const settings = z.object({ emoji: z.boolean() })

export type Settings = z.infer<typeof settings>
