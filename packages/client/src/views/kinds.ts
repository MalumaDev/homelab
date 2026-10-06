// The kinds of collection, as data rather than interface text (FR-B-16).
import type { NewCollection } from '@homelab/contract/content'

export type Kind = NewCollection['kind']

export const defaultKind: Kind = 'personal'

export const kindOf = (value: unknown): Kind => (value === 'shared' ? 'shared' : 'personal')
