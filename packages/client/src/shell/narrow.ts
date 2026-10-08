// Whether the page is narrower than 900 px, where the sidebar becomes a drawer (task-65, decision-17).
import { useSyncExternalStore } from 'react'

const narrowQuery = '(max-width: 899px)'

export const useNarrow = () =>
  useSyncExternalStore(
    (changed) => {
      const query = window.matchMedia(narrowQuery)
      query.addEventListener('change', changed)
      return () => {
        query.removeEventListener('change', changed)
      }
    },
    () => window.matchMedia(narrowQuery).matches,
  )
