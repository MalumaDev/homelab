// The system's appearance (FR-G-16, FR-G-19): an accent colour for each theme and the name and logo it shows, read
// without a session so public pages show them too. Its rules are in appearance-rules.ts.
import { z } from 'zod'
import { colourPattern, nameLimit } from './appearance-rules.ts'

export const hexColour = z.string().regex(colourPattern)

// Each theme's accent; none is the interface's own.
export const accents = z.object({ light: hexColour.nullable(), dark: hexColour.nullable() })

export const appearanceName = z.object({ name: z.string().trim().min(1).max(nameLimit) })

export const appearance = z.object({
  name: z.string(),
  accent: accents,
  // The logo's address, changing with each new logo; none shows the system's own.
  logo: z.string().nullable(),
})

export type Accents = z.infer<typeof accents>
export type Appearance = z.infer<typeof appearance>
