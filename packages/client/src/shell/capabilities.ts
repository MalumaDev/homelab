// What this installation offers (FR-G-23, FR-G-25), asked once: whether it is the desktop app's local mode, where
// what only a team needs is not shown, and whether the computer's git can be used.
import { useQuery } from '@tanstack/react-query'
import { ApiError } from '../api/api.ts'
import { api } from '../api/client.ts'

export const capabilitiesKey = ['capabilities']

export const useCapabilities = () =>
  useQuery({ queryKey: capabilitiesKey, queryFn: api.capabilities, staleTime: Infinity })

// A collection refused for want of a usable git (FR-G-25): the dialog says what to do instead of an error.
export const gitRefused = (error: unknown): boolean =>
  error instanceof ApiError && error.code.startsWith('git-')

// Local mode: one person alone, with no groups, sharing, invitations or administration of members to show.
export const useLocal = (): boolean => useCapabilities().data?.local === true

// Known to serve a team: what only a team has is asked of the server only then, never refused in local mode.
export const useTeam = (): boolean => useCapabilities().data?.local === false
