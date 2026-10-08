// Shift+F10 and the menu key open a tree row's menu, as in the agreed prototype, where the browser does
// not turn them into a context menu. React Aria keeps a row's own keys, so the tree's element listens
// to what reaches it.
import { useEffect, useRef } from 'react'

export const useMenuKey = (open: (rowKey: string) => void) => {
  const tree = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const listening = new AbortController()
    tree.current?.addEventListener(
      'keydown',
      (event) => {
        if (!(event.key === 'F10' && event.shiftKey) && event.key !== 'ContextMenu') return
        const row = event.target instanceof HTMLElement ? event.target.closest('[data-key]') : null
        const key = row?.getAttribute('data-key')
        if (key === null || key === undefined) return
        event.preventDefault()
        open(key)
      },
      { signal: listening.signal },
    )
    return () => {
      listening.abort()
    }
  }, [open])
  return tree
}
