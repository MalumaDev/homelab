// Values the binding screens need that are not words of the interface (frontend.md: the translation lint checks
// every word of the views).
import type { BindingChange } from '@homelab/contract/bindings'
import type { BindingTarget } from '../api/api.ts'

// FR-G-01's defaults: the branch most repositories start with, and the folder unless another is given.
export const defaultBranch = 'main'
export const defaultFolder = 'docs'

// Where the git host calls for a binding (decision-28 point 8).
export const hookAddress = (origin: string, bindingId: string): string =>
  `${origin}/api/git/hooks/${bindingId}`

export interface BindingDraft {
  readonly address: string
  readonly branch: string
  readonly folder: string
  readonly credentialId: string
  readonly perMember: boolean
  // The agents' files written into the folder (FR-G-15).
  readonly agentFiles: boolean
}

export const emptyDraft: BindingDraft = {
  address: '',
  branch: defaultBranch,
  folder: defaultFolder,
  credentialId: '',
  perMember: false,
  agentFiles: false,
}

export const changeOf = (draft: BindingDraft): BindingChange => ({
  address: draft.address.trim(),
  branch: draft.branch.trim() || defaultBranch,
  folder: draft.folder.trim() || defaultFolder,
  credentialId: draft.credentialId,
  perMember: draft.perMember,
  agentFiles: draft.agentFiles,
})

export const bindingsKey = ['bindings']
export const sshHostsKey = ['ssh-hosts']

// SSH's port unless a host says another.
export const defaultPort = 22
export const collectionHref = (collectionId: string): string => `/collections/${collectionId}`
export const addressExample = 'https://git.example.test/team/handbook.git'

// A part's binding, as the git mark reads it: a collection's, or a subtree's by its bound document.
export const bindingKeyOf = (partId: string) => ['binding', partId]

// What a binding is of: a git collection, or a database collection's subtree by its bound document.
export const collectionTarget = (id: string): BindingTarget => ({ kind: 'collections', id })
export const documentTarget = (id: string): BindingTarget => ({ kind: 'documents', id })
