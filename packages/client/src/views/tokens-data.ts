// Values the tokens page needs that are not words of the interface (frontend.md: the translation lint checks every
// word of the views).
import type { NewToken } from '@homelab/contract/tokens'

export type Access = 'read' | 'write'
export const reads: Access = 'read'
export const writes: Access = 'write'
export const accessOf = (value: unknown): Access => (value === 'write' ? 'write' : 'read')

// The form's fields as a new token: a date it is refused after, its end in the member's own time.
export const tokenFrom = (form: FormData, access: Access, mentions: boolean): NewToken => {
  const text = (name: string) => {
    const value = form.get(name)
    return typeof value === 'string' ? value : ''
  }
  const until = text('until')
  return {
    name: text('name'),
    access,
    mentions: access === 'write' && mentions,
    ...(until === '' ? {} : { expiresAt: new Date(`${until}T23:59:59`).toISOString() }),
  }
}

// Where an agent uses a token: the MCP server, the command-line client and its skill (FR-G-08, FR-G-20).
export const agentAddresses = (address: string) =>
  [`${address}/mcp`, `${address}/agents/homelab.mjs`, `${address}/agents/SKILL.md`] as const

export const fields = { name: 'name', until: 'until' } as const
export const noAutofill = 'off'
export const tokensKey = ['tokens']
