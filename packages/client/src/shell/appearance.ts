// The system's appearance on the page (FR-G-16, FR-G-19): the administrator's accent for each theme as the tokens'
// variables, set through the style object, which the content security policy allows (decision-23); the system's name
// as the tab's title and its logo as the tab's icon. Read without a session, so public pages show them too.
import type { Accents, Appearance } from '@homelab/contract/appearance'
import { onAccent } from '@homelab/contract/appearance-rules'
import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { api } from '../api/client.ts'

export const appearanceKey = ['appearance']

// None set, the tokens' own.
export const applyAccents = (accents: Accents, root = document.documentElement): void => {
  for (const theme of ['light', 'dark'] as const) {
    const accent = accents[theme]
    const values = {
      [`--system-accent-${theme}`]: accent,
      [`--system-accent-strong-${theme}`]: accent,
      [`--system-on-accent-${theme}`]: accent === null ? null : onAccent(accent),
    }
    for (const [name, value] of Object.entries(values))
      if (value === null) root.style.removeProperty(name)
      else root.style.setProperty(name, value)
  }
}

const applyBrand = ({ name, logo }: Appearance): void => {
  document.title = name
  const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  // `data:,` asks for nothing, so no request is sent and redirected to sign-in.
  if (icon !== null) icon.href = logo ?? 'data:,'
}

export const useAppearance = (): Appearance | undefined => {
  const appearance = useQuery({ queryKey: appearanceKey, queryFn: api.appearance })
  const data = appearance.data
  useEffect(() => {
    if (data === undefined) return
    applyAccents(data.accent)
    applyBrand(data)
  }, [data])
  return data
}
