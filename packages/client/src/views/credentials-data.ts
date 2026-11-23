// Values the credentials page needs that are not words of the interface (frontend.md: the translation lint checks
// every word of the views).
import type { Credential, CredentialSharing, NewCredential } from '@homelab/contract/credentials'
import type { Entry } from './access/access-editor.tsx'

export type CredentialKind = 'token' | 'ssh'
export const tokenKind: CredentialKind = 'token'
export const sshKind: CredentialKind = 'ssh'
export const kindOf = (value: unknown): CredentialKind => (value === 'ssh' ? 'ssh' : 'token')

// The only level of a credential's sharing: may use it.
export type Use = 'use'
export const use: Use = 'use'

// A browser never fills a credential in.
export const noAutofill = 'off'

export type Open = 'share' | 'rename' | 'delete'
export const sharing: Open = 'share'
export const renaming: Open = 'rename'
export const deleting: Open = 'delete'

// Whom it is shared with, as the server is sent it.
export const sharingOf = (credential: Credential): CredentialSharing => ({
  members: credential.sharing?.members.map((member) => member.id) ?? [],
  groups: credential.sharing?.groups ?? [],
})

// Whom it is shared with, as the access editor lists them.
export const entriesOf = (credential: Credential): Entry<Use>[] => [
  ...(credential.sharing?.groups.map((name) => ({
    person: { kind: 'group' as const, name },
    level: use,
  })) ?? []),
  ...(credential.sharing?.members.map((member) => ({
    person: { kind: 'member' as const, id: member.id, name: member.name },
    level: use,
  })) ?? []),
]

// The form's fields as a new credential.
export const credentialFrom = (form: FormData, kind: CredentialKind): NewCredential => {
  const text = (name: string) => {
    const value = form.get(name)
    return typeof value === 'string' ? value : ''
  }
  const user = text('user').trim()
  return kind === 'token'
    ? { name: text('name'), kind, token: text('secret').trim(), ...(user === '' ? {} : { user }) }
    : { name: text('name'), kind, key: text('secret') }
}

export const fields = { name: 'name', user: 'user', secret: 'secret' } as const
export const credentialsKey = ['credentials']
