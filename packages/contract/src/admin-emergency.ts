// Personal collections for administrators (FR-A-20, FR-A-18): listed with their owner, name and number of members with
// access, nothing more; opened only through emergency access, with a reason, read-only, for the configured time.
import { z } from 'zod'

export const emergencyWindow = z.object({ startedAt: z.string(), endsAt: z.string() })

export const personalCollection = z.object({
  id: z.string(),
  name: z.string(),
  owner: z.object({ id: z.string(), name: z.string() }),
  members: z.number().int().min(1),
  // The administrator's own emergency access to it while it lasts.
  emergency: emergencyWindow.nullable(),
})

export const personalCollections = z.object({
  collections: z.array(personalCollection),
  // How long an emergency access lasts, as the deployment sets it.
  minutes: z.number().int().positive(),
})

export const reasonLimit = 500
export const emergencyStart = z.object({ reason: z.string().trim().min(1).max(reasonLimit) })

export type PersonalCollection = z.infer<typeof personalCollection>
export type PersonalCollections = z.infer<typeof personalCollections>
export type EmergencyWindow = z.infer<typeof emergencyWindow>
