// The command palette's container (FR-F-08): opened by Ctrl+K (Cmd+K) anywhere or by the top bar's button,
// the titles found on the server as typed, and what is chosen done: a document opened, the full search,
// the home, the theme or the language switched.
import type { Language, Theme } from '@homelab/contract/identity'
import { Trans, useLingui } from '@lingui/react/macro'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Search } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Button } from 'react-aria-components'
import { api } from '../api/client.ts'
import { Palette } from '../views/palette.tsx'
import { documentHref } from '../views/sharing-data.ts'
import {
  deviceDark,
  otherLanguage,
  otherTheme,
  searchAddress,
  shortcut,
  usePaletteKey,
} from './palette.ts'

interface CommandPaletteProps {
  readonly language: Language
  readonly theme: Theme
  readonly narrow: boolean
  readonly onLanguage: (language: Language) => void
  readonly onTheme: (theme: Theme) => void
}

export const CommandPalette = ({
  language,
  theme,
  narrow,
  onLanguage,
  onTheme,
}: CommandPaletteProps) => {
  const { t } = useLingui()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const openPalette = useCallback(() => {
    setOpen(true)
  }, [])
  usePaletteKey(openPalette)
  const typed = query.trim()
  const found = useQuery({
    queryKey: ['palette', typed],
    queryFn: async () => api.search({ title: typed }),
    enabled: open && typed !== '',
    placeholderData: keepPreviousData,
  })
  const close = () => {
    setOpen(false)
    setQuery('')
  }
  const other = otherLanguage(language)
  return (
    <>
      <Button
        onPress={openPalette}
        aria-label={t`Search or jump to…`}
        aria-keyshortcuts={shortcut.aria}
        className="inline-flex min-h-8 items-center gap-2 rounded-control border border-control bg-raised px-2.5 text-[14px] text-muted outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-accent"
      >
        <Search size={16} aria-hidden />
        {narrow ? null : (
          <>
            <span>
              <Trans>Search or jump to…</Trans>
            </span>
            <kbd className="ms-auto rounded-[4px] border border-line px-1.5 font-mono text-[11px]">
              {shortcut.shown}
            </kbd>
          </>
        )}
      </Button>
      <Palette
        isOpen={open}
        onOpenChange={(opened) => {
          if (opened) setOpen(true)
          else close()
        }}
        query={query}
        onQuery={setQuery}
        documents={
          typed === ''
            ? []
            : (found.data?.results ?? []).map((result) => ({
                id: result.id,
                title: result.title,
                collection: result.collection.name,
              }))
        }
        otherLanguage={other}
        onOpen={(id) => {
          close()
          void navigate({ to: documentHref(id) })
        }}
        onAction={(action) => {
          close()
          if (action === 'search')
            void navigate({ to: searchAddress, search: { words: typed, mine: false } })
          else if (action === 'home') void navigate({ to: '/' })
          else if (action === 'theme') onTheme(otherTheme(theme, deviceDark()))
          else onLanguage(other)
        }}
      />
    </>
  )
}
