// Who has access, and adding someone found by name: the one pattern of the agreed prototype for roles,
// a document's permissions and invitations (FR-A-07, FR-A-08, FR-A-19). Whoever may not change them
// sees the list alone (FR-A-13). A view: the container searches and saves.
import { Trans, useLingui } from '@lingui/react/macro'
import { Users } from 'lucide-react'
import { useId, useState } from 'react'
import {
  Button,
  ComboBox,
  Input,
  Label,
  ListBox,
  ListBoxItem,
  Popover,
} from 'react-aria-components'
import { control } from '../../ui/styles.ts'
import { initials, personKey, toMiddle, type Person } from './people.ts'

interface Suggestion {
  readonly id: string
  readonly person: Person
}

export interface Level<L extends string> {
  readonly id: L
  readonly label: string
}

export interface Entry<L extends string> {
  readonly person: Person
  readonly level: L
  // A state to show beside the person, such as "waiting for an answer".
  readonly note?: string
}

interface AccessEditorProps<L extends string> {
  readonly entries: readonly Entry<L>[]
  readonly levels: readonly Level<L>[]
  // The levels every member may be given; all of them when not said.
  readonly everyoneLevels?: readonly L[]
  readonly canChange: boolean
  readonly query: string
  readonly onQueryChange: (query: string) => void
  readonly found: readonly Person[]
  readonly onAdd: (person: Person, level: L) => void
  readonly onLevel?: (person: Person, level: L) => void
  readonly onRemove: (person: Person) => void
}

export const AccessEditor = <L extends string>({
  entries,
  levels,
  everyoneLevels,
  canChange,
  query,
  onQueryChange,
  found,
  onAdd,
  onLevel,
  onRemove,
}: AccessEditorProps<L>) => {
  const { t } = useLingui()
  const levelId = useId()
  const [first] = levels
  const [adding, setAdding] = useState<L | undefined>(first?.id)
  const nameOf = (person: Person): string =>
    person.kind === 'everyone' ? t`Every member` : person.name
  const levelsFor = (person: Person) =>
    person.kind === 'everyone' && everyoneLevels !== undefined
      ? levels.filter((level) => everyoneLevels.includes(level.id))
      : levels
  const present = new Set(entries.map((entry) => personKey(entry.person)))
  const suggestions = found.filter((person) => !present.has(personKey(person)))
  return (
    <div className="grid gap-3">
      {canChange ? (
        <div className="flex flex-wrap items-end gap-2">
          <ComboBox
            className="grid min-w-48 flex-1 gap-1"
            inputValue={query}
            onInputChange={onQueryChange}
            // Opens as the member types, before the directory has answered, and fills when it does;
            // closes once the field is emptied by an addition.
            allowsEmptyCollection={query.trim() !== ''}
            value={null}
            onChange={(key) => {
              const chosen = suggestions.find((person) => personKey(person) === key)
              if (chosen === undefined || adding === undefined) return
              const allowed = levelsFor(chosen)
              const level = allowed.some((each) => each.id === adding) ? adding : allowed[0]?.id
              if (level !== undefined) onAdd(chosen, level)
              onQueryChange('')
            }}
          >
            <Label className="text-[13px] font-semibold">
              <Trans>Add people or groups</Trans>
            </Label>
            <Input
              className={control}
              // Brought towards the middle of the screen as it is focused, so that its list opens where it can
              // be seen: one opened below the screen's edge (a long page at phone width) scrolled the page
              // to its first choice, and WebKit then lost that choice, adding no one (task-89).
              onFocus={(event) => {
                toMiddle(event.currentTarget)
              }}
            />
            <Popover className="min-w-(--trigger-width) rounded-panel border border-line bg-raised p-1 text-ink shadow-raise">
              <ListBox<Suggestion>
                items={suggestions.map((person) => ({ id: personKey(person), person }))}
                className="max-h-64 overflow-auto outline-none"
                renderEmptyState={() => (
                  <p className="px-2 py-1.5 text-[14px] text-muted">
                    <Trans>No one found.</Trans>
                  </p>
                )}
              >
                {(item) => (
                  <ListBoxItem
                    textValue={nameOf(item.person)}
                    className="flex cursor-pointer items-center gap-2 rounded-control px-2 py-1.5 text-[14px] outline-none data-[focused]:bg-sunken"
                  >
                    {item.person.kind === 'member' ? (
                      <span>
                        {item.person.name}
                        {item.person.email === undefined || item.person.email === null ? null : (
                          <span className="ml-2 text-[12px] text-muted">{item.person.email}</span>
                        )}
                      </span>
                    ) : (
                      <>
                        <Users size={14} aria-hidden className="text-muted" />
                        <span>{nameOf(item.person)}</span>
                        {item.person.kind === 'group' ? (
                          <span className="text-[12px] text-muted">
                            <Trans>group</Trans>
                          </span>
                        ) : null}
                      </>
                    )}
                  </ListBoxItem>
                )}
              </ListBox>
            </Popover>
          </ComboBox>
          {levels.length > 1 ? (
            <>
              <label htmlFor={levelId} className="sr-only">
                <Trans>Access for people added</Trans>
              </label>
              <select
                id={levelId}
                value={adding}
                onChange={(event) => {
                  setAdding(levels.find((level) => level.id === event.currentTarget.value)?.id)
                }}
                className={control}
              >
                {levels.map((level) => (
                  <option key={level.id} value={level.id}>
                    {level.label}
                  </option>
                ))}
              </select>
            </>
          ) : null}
        </div>
      ) : null}
      <ul className="grid gap-1" aria-label={t`People with access`}>
        {entries.length === 0 ? (
          <li className="text-[14px] text-muted">
            <Trans>Nobody yet.</Trans>
          </li>
        ) : null}
        {entries.map((entry) => {
          const name = nameOf(entry.person)
          const level = levels.find((each) => each.id === entry.level)
          return (
            <li key={personKey(entry.person)} className="flex min-h-9 items-center gap-2">
              <span
                aria-hidden
                className="grid size-7 shrink-0 place-items-center rounded-full bg-sunken text-[11px] font-semibold text-muted"
              >
                {entry.person.kind === 'member' ? initials(entry.person.name) : <Users size={14} />}
              </span>
              <span className="min-w-0 flex-1 truncate text-[14px]">{name}</span>
              {entry.note === undefined ? null : (
                <span className="text-[12px] text-muted">{entry.note}</span>
              )}
              {canChange && onLevel !== undefined ? (
                <select
                  aria-label={t`Access for ${name}`}
                  value={entry.level}
                  onChange={(event) => {
                    const chosen = levels.find((each) => each.id === event.currentTarget.value)
                    if (chosen !== undefined) onLevel(entry.person, chosen.id)
                  }}
                  className={`${control} w-64`}
                >
                  {levelsFor(entry.person).map((each) => (
                    <option key={each.id} value={each.id}>
                      {each.label}
                    </option>
                  ))}
                </select>
              ) : levels.length > 1 ? (
                <span className="text-[13px] text-muted">{level?.label}</span>
              ) : null}
              {canChange ? (
                <Button
                  onPress={() => {
                    onRemove(entry.person)
                  }}
                  aria-label={t`Remove ${name}`}
                  className="rounded-control border border-control px-2 py-1 text-[13px] text-ink outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Trans>Remove</Trans>
                </Button>
              ) : null}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
