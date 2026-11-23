// A member's own git credentials (FR-G-18; interfaces.md, credentials): named, an HTTPS token or an SSH key, the
// value written once and never returned (FR-G-04).
import { z } from 'zod'

const name = z.string().trim().min(1).max(200)

// A token is one line; a key is OpenSSH's or PEM's private key text.
export const newCredential = z.discriminatedUnion('kind', [
  z.object({
    name,
    kind: z.literal('token'),
    user: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .regex(/^[^\s:]+$/)
      .optional(),
    token: z
      .string()
      .min(1)
      .max(4096)
      .regex(/^[\x21-\x7e]+$/),
  }),
  z.object({
    name,
    kind: z.literal('ssh'),
    key: z
      .string()
      .max(16_384)
      .regex(
        /^-----BEGIN [A-Z ]*PRIVATE KEY-----\r?\n[\s\S]+\r?\n-----END [A-Z ]*PRIVATE KEY-----\s*$/,
      ),
  }),
])

export const credentialRename = z.object({ name })

// Whom a credential is shared with, besides its owner: members by identifier, groups by name.
export const credentialSharing = z.object({
  members: z.array(z.string().max(100)).max(200).readonly(),
  groups: z.array(z.string().min(1).max(200)).max(200).readonly(),
})

// A credential the member may use: their own, with whom it is shared, or one shared with them.
export const credential = z
  .object({
    id: z.string(),
    name: z.string(),
    kind: z.enum(['token', 'ssh']),
    user: z.string().nullable(),
    owner: z.object({ id: z.string(), name: z.string() }).readonly(),
    mine: z.boolean(),
    // Told to its owner only: whom it is shared with, members by name, and the collections whose bindings use it,
    // which stop when it is deleted (FR-G-18).
    sharing: z
      .object({
        members: z.array(z.object({ id: z.string(), name: z.string() }).readonly()).readonly(),
        groups: z.array(z.string()).readonly(),
      })
      .readonly()
      .nullable(),
    usedBy: z
      .array(z.object({ id: z.string(), name: z.string() }).readonly())
      .readonly()
      .nullable(),
    createdAt: z.string(),
  })
  .readonly()

export const credentialList = z.object({ credentials: z.array(credential).readonly() })

export type NewCredential = z.infer<typeof newCredential>
export type CredentialSharing = z.infer<typeof credentialSharing>
export type Credential = z.infer<typeof credential>
export type CredentialList = z.infer<typeof credentialList>
