// The kinds of collection, as data rather than interface text (FR-B-16).
import type { Collection, NewCollection } from '@homelab/contract/content'

export type Kind = NewCollection['kind']

export const defaultKind: Kind = 'personal'

export const kindOf = (value: unknown): Kind => (value === 'shared' ? 'shared' : 'personal')

// What the import button offers to pick (decision-19 point 1).
export const archiveTypes: readonly string[] = ['application/zip', '.zip']

// Where a collection's documents live, chosen when it is made (FR-B-01, FR-B-02; decision-25).
export type Storage = Collection['storage']
export const defaultStorage: Storage = 'database'
export const gitStorage: Storage = 'git'
export const storageOf = (value: unknown): Storage =>
  value === gitStorage ? gitStorage : defaultStorage
