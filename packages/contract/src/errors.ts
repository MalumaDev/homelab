// The one error shape of every API response (interfaces.md, Errors; decision-15).
import { z } from 'zod'

export const violation = z.object({
  path: z.string(),
  code: z.string(),
})

export const errorResponse = z.object({
  status: z.number().int().min(400).max(599),
  code: z.string(),
  violations: z.array(violation),
  requestId: z.string(),
})

export type ErrorResponse = z.infer<typeof errorResponse>
