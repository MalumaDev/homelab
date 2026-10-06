// The app's api instance, and whether the server has moved to a newer release (NFR-044).
import { useSyncExternalStore } from 'react'
import { createApi } from './api.ts'

let stale = false
const listeners = new Set<() => void>()

export const api = createApi({
  release: import.meta.env.VITE_RELEASE,
  onStale: () => {
    stale = true
    for (const listener of listeners) listener()
  },
})

export const useStaleRelease = (): boolean =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    () => stale,
  )
