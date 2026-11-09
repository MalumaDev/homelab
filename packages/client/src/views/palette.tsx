// The command palette as the agreed prototype shows it (FR-F-08): a title or an action typed, the documents
// whose title holds it, then the actions, the full search for what was typed first; arrows move, Enter
// chooses, Escape closes. A view: it receives the documents found and reports what the member chooses.
import type { Language } from '@homelab/contract/identity'
import { Trans, useLingui } from '@lingui/react/macro'
import { FileText, Globe, Home, Search, SunMoon } from 'lucide-react'
import {
  Autocomplete,
  Dialog,
  Header,
  Heading,
  Input,
  ListBox,
  ListBoxItem,
  ListBoxSection,
  Modal,
  ModalOverlay,
  SearchField,
} from 'react-aria-components'
import { keyCap as key, paletteGroup as group, paletteOption as option } from '../ui/styles.ts'
import { EmojiText } from '../ui/emoji-text.tsx'
import { firstChoice, folded, keys, languageOffer } from './palette-data.ts'

export type PaletteAction = 'search' | 'home' | 'theme' | 'language'

interface PaletteProps {
  readonly isOpen: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly query: string
  readonly onQuery: (query: string) => void
  // The documents whose title holds what was typed, as the server found them.
  readonly documents: readonly {
    readonly id: string
    readonly title: string
    readonly collection: string
  }[]
  readonly otherLanguage: Language
  readonly onOpen: (id: string) => void
  readonly onAction: (action: PaletteAction) => void
}

export const Palette = ({
  isOpen,
  onOpenChange,
  query,
  onQuery,
  documents,
  otherLanguage,
  onOpen,
  onAction,
}: PaletteProps) => {
  const { t } = useLingui()
  const typed = query.trim()
  const actions = [
    {
      id: 'search' as const,
      label: typed === '' ? t`Search every document` : t`Search every document for “${typed}”`,
      Icon: Search,
    },
    { id: 'home' as const, label: t`Go to home`, Icon: Home },
    { id: 'theme' as const, label: t`Switch between light and dark`, Icon: SunMoon },
    { id: 'language' as const, label: languageOffer[otherLanguage], Icon: Globe },
  ].filter((action) => action.id === 'search' || folded(action.label).includes(folded(typed)))
  const shown = documents.slice(0, 8)
  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable
      className="fixed inset-0 z-20 bg-ink/30 p-4"
    >
      <Modal className="mx-auto mt-[12vh] w-full max-w-xl overflow-hidden rounded-panel border border-line bg-raised text-ink shadow-dialog">
        <Dialog className="outline-none">
          <Heading slot="title" className="sr-only">
            <Trans>Command palette</Trans>
          </Heading>
          <Autocomplete inputValue={query} onInputChange={onQuery}>
            <SearchField
              // oxlint-disable-next-line jsx-a11y/no-autofocus -- a modal dialog opened to type in moves the focus to its field (WAI-ARIA dialog pattern)
              autoFocus
              aria-label={t`Type a title or an action`}
              className="flex items-center gap-2 border-b border-line px-3.5 py-2.5 focus-within:shadow-[inset_0_-2px_0_var(--accent)]"
            >
              <Search size={18} aria-hidden className="shrink-0 text-muted" />
              <Input
                placeholder={t`Type a title or an action`}
                className="min-h-8 min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none [&::-webkit-search-cancel-button]:hidden"
              />
            </SearchField>
            {/* Drawn again when the documents found change, the first choice active, as the prototype does:
                otherwise the choice active before they arrived stays, and Enter runs it. */}
            <ListBox
              key={shown.map((document) => document.id).join(' ')}
              // oxlint-disable-next-line jsx-a11y/no-autofocus -- the list's active choice, shown to the field beside it (aria-activedescendant); the keyboard stays in the field
              autoFocus={firstChoice}
              aria-label={t`Command palette`}
              onAction={(id) => {
                const action = actions.find((each) => each.id === id)
                if (action === undefined) onOpen(String(id))
                else onAction(action.id)
              }}
              className="max-h-[50vh] overflow-y-auto p-1.5 outline-none"
            >
              {shown.length === 0 ? null : (
                <ListBoxSection>
                  <Header className={group}>
                    <Trans>Documents</Trans>
                  </Header>
                  {shown.map((document) => (
                    <ListBoxItem
                      key={document.id}
                      id={document.id}
                      textValue={document.title}
                      className={option}
                    >
                      <FileText size={16} aria-hidden className="shrink-0 text-muted" />
                      <span className="min-w-0 truncate">
                        <EmojiText text={document.title} />
                      </span>
                      <span className="ms-auto max-w-[45%] truncate ps-3 text-[13px] text-muted">
                        {document.collection}
                      </span>
                    </ListBoxItem>
                  ))}
                </ListBoxSection>
              )}
              <ListBoxSection>
                <Header className={group}>
                  <Trans>Actions</Trans>
                </Header>
                {actions.map(({ id, label, Icon }) => (
                  <ListBoxItem key={id} id={id} textValue={label} className={option}>
                    <Icon size={16} aria-hidden className="shrink-0 text-muted" />
                    {label}
                  </ListBoxItem>
                ))}
              </ListBoxSection>
            </ListBox>
          </Autocomplete>
          <div className="flex flex-wrap gap-3.5 border-t border-line px-3.5 py-2 text-[12px] text-muted">
            <span>
              <kbd className={key}>↑</kbd> <kbd className={key}>↓</kbd> <Trans>to move</Trans>
            </span>
            <span>
              <kbd className={key}>{keys.enter}</kbd> <Trans>to open</Trans>
            </span>
            <span>
              <kbd className={key}>{keys.escape}</kbd> <Trans>to close</Trans>
            </span>
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
