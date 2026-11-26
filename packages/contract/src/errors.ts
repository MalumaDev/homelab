// The one error shape of every API response (interfaces.md, Errors; decision-15).
import { z } from 'zod'

export const violation = z.object({
  path: z.string(),
  code: z.string(),
  // The bound broken, for a value too long or too short (FR-B-18).
  limit: z.number().optional(),
  // The value measured against that bound, for an accent colour's contrast (FR-G-16).
  measured: z.number().optional(),
  // The value found, for a lock who holds it and until when (FR-C-16).
  value: z.string().optional(),
})

export const errorResponse = z.object({
  status: z.number().int().min(400).max(599),
  code: z.string(),
  violations: z.array(violation),
  requestId: z.string(),
})

export type ErrorResponse = z.infer<typeof errorResponse>
