// The kinds of collection, as data rather than interface text (FR-B-16).
import type { Collection, NewCollection } from '@homelab/contract/content'
import type { Capabilities } from '@homelab/contract/identity'

export type Kind = NewCollection['kind']

export const defaultKind: Kind = 'personal'

export const kindOf = (value: unknown): Kind => (value === 'shared' ? 'shared' : 'personal')

// What the import button offers to pick (decision-19 point 1).
export const archiveTypes: readonly string[] = ['application/zip', '.zip']

// Where a collection's documents live, chosen when it is made (FR-B-01, FR-B-02; decision-25).
export type Storage = Collection['storage']
export const defaultStorage: Storage = 'database'
export const gitStorage: Storage = 'git'
// Alone in the desktop app, every collection is made as the kind git collections are (FR-G-23).
export const localKind: Kind = 'shared'

// The computer's git, as the server finds it, and where git is had for every system (FR-G-25).
export type GitState = Capabilities['git']
export const usableGit: GitState = 'usable'
export const missingGit: GitState = 'missing'
export const gitDownloads = 'https://git-scm.com/downloads'

export const storageOf = (value: unknown): Storage =>
  value === gitStorage ? gitStorage : defaultStorage
