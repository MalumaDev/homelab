// The find bar over a document's text, as the prototype's (FR-F-09): the words to find, how many were found and
// which is current, the next and the previous; for an editor only, a second row replacing the current one or all
// (AC-F-09-1). Enter goes to the next, Shift+Enter to the previous, Escape closes. A view.
import { Trans, useLingui } from '@lingui/react/macro'
import { ChevronDown, ChevronUp, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button, Input, TextField } from 'react-aria-components'
import { control, iconButton, secondary } from '../ui/styles.ts'

interface FindBarProps {
  readonly query: string
  readonly count: number
  // The index of the current match.
  readonly at: number
  readonly onQuery: (query: string) => void
  readonly onNext: () => void
  readonly onPrevious: () => void
  readonly onClose: () => void
  // Given to an editor only.
  readonly onReplace?: ((text: string, every: boolean) => void) | undefined
}

export const FindBar = ({
  query,
  count,
  at,
  onQuery,
  onNext,
  onPrevious,
  onClose,
  onReplace,
}: FindBarProps) => {
  const { t } = useLingui()
  const [text, setText] = useState('')
  const first = at + 1
  // Opened, the words to find take the focus.
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => {
    field.current?.focus()
  }, [])
  return (
    <search
      aria-label={t`Find and replace`}
      className="sticky top-[30px] z-10 mb-3 grid gap-1.5 rounded-control border border-line bg-raised px-2.5 py-2 shadow-raise print:hidden"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <TextField
          aria-label={t`Find in this document`}
          value={query}
          onChange={onQuery}
          className="flex min-w-32 flex-1"
        >
          <Input
            ref={field}
            placeholder={t`Find`}
            onKeyDown={(event) => {
              if (event.key === 'Escape') onClose()
              if (event.key !== 'Enter') return
              event.preventDefault()
              if (event.shiftKey) onPrevious()
              else onNext()
            }}
            className={`${control} w-full`}
          />
        </TextField>
        <output aria-live="polite" className="min-w-22 text-[13px] text-muted tabular-nums">
          {query === '' ? null : count === 0 ? (
            <Trans>No match</Trans>
          ) : (
            <Trans>
              {first} of {count}
            </Trans>
          )}
        </output>
        <Button
          aria-label={t`Previous match`}
          onPress={onPrevious}
          isDisabled={count === 0}
          className={iconButton}
        >
          <ChevronUp size={16} aria-hidden />
        </Button>
        <Button
          aria-label={t`Next match`}
          onPress={onNext}
          isDisabled={count === 0}
          className={iconButton}
        >
          <ChevronDown size={16} aria-hidden />
        </Button>
        <Button aria-label={t`Close find and replace`} onPress={onClose} className={iconButton}>
          <X size={16} aria-hidden />
        </Button>
      </div>
      {onReplace === undefined ? null : (
        <div className="flex flex-wrap items-center gap-1.5">
          <TextField
            aria-label={t`Replace with`}
            value={text}
            onChange={setText}
            className="flex min-w-32 flex-1"
          >
            <Input
              placeholder={t`Replace with`}
              onKeyDown={(event) => {
                if (event.key === 'Escape') onClose()
              }}
              className={`${control} w-full`}
            />
          </TextField>
          <Button
            onPress={() => {
              onReplace(text, false)
            }}
            isDisabled={count === 0}
            className={secondary}
          >
            <Trans>Replace</Trans>
          </Button>
          <Button
            onPress={() => {
              onReplace(text, true)
            }}
            isDisabled={count === 0}
            className={secondary}
          >
            <Trans>Replace all</Trans>
          </Button>
        </div>
      )}
    </search>
  )
}
