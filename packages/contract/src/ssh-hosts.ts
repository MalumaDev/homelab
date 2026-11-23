// The SSH hosts an administrator approves (FR-G-05; interfaces.md, ssh-hosts): a host scanned shows its keys by
// their SHA-256 fingerprints; the ones approved are the only hosts a binding over SSH connects to.
import { z } from 'zod'

// The host as an administrator writes it; checked again by the server, which never passes it as an option.
export const hostAddress = z.object({
  host: z.string().trim().min(1).max(253),
  port: z.number().int().min(1).max(65_535).default(22),
})

export const hostScan = hostAddress.extend({
  keys: z.array(z.object({ type: z.string(), fingerprint: z.string() }).readonly()).readonly(),
})

// The fingerprints the administrator checked and approves, as the scan showed them.
export const hostApproval = hostAddress.extend({
  fingerprints: z.array(z.string().max(100)).min(1).max(20).readonly(),
})

export const approvedHost = z
  .object({
    id: z.string(),
    host: z.string(),
    port: z.number().int(),
    type: z.string(),
    fingerprint: z.string(),
    approvedBy: z.string(),
    approvedAt: z.string(),
  })
  .readonly()

export const approvedHosts = z.object({ hosts: z.array(approvedHost).readonly() })

export type HostScan = z.infer<typeof hostScan>
export type ApprovedHost = z.infer<typeof approvedHost>
