// A document's tags, each in its colour; an editor adds and removes them, and colours a tag for everyone
// (FR-B-10), as in the agreed prototype, but only after choosing to edit them, so a stray click removes
// nothing (owner, 2026-10-08). A view: it receives the tags and reports what the member does.
import type { Hue, Tag } from '@homelab/contract/tags'
import { Trans, useLingui } from '@lingui/react/macro'
import { Check, Pencil, Tag as TagIcon, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { Button, Dialog, DialogTrigger, Popover } from 'react-aria-components'
import { quiet } from '../ui/styles.ts'
import { hueOrder, hueStyle, swatchStyle } from './tags-data.ts'
import { EmojiText } from '../ui/emoji-text.tsx'

interface DocumentTagsProps {
  readonly tags: readonly Readonly<Tag>[]
  readonly editable: boolean
  // The tags in use, offered while typing.
  readonly suggestions: readonly string[]
  readonly onChange: (tags: readonly string[]) => void
  readonly onColour: (name: string, hue: Hue) => void
}

// The eight hues by name, for tags and icons (FR-B-10, FR-B-20).
export const useHueNames = (): Readonly<Record<Hue, string>> => {
  const { t } = useLingui()
  return {
    gray: t`Gray`,
    red: t`Red`,
    orange: t`Orange`,
    yellow: t`Yellow`,
    green: t`Green`,
    teal: t`Teal`,
    blue: t`Blue`,
    purple: t`Purple`,
  }
}

const ColourPicker = ({
  tag,
  onColour,
}: {
  readonly tag: Readonly<Tag>
  readonly onColour: (hue: Hue) => void
}) => {
  const { t } = useLingui()
  const names = useHueNames()
  const name = tag.name
  const label = t`Colour of the tag ${name}`
  return (
    <DialogTrigger>
      <Button
        aria-label={label}
        className="min-h-6 rounded-full px-2 text-[12px] outline-none focus-visible:ring-2 focus-visible:ring-accent"
        style={hueStyle(tag.hue)}
      >
        <EmojiText text={tag.name} />
      </Button>
      <Popover className="rounded-panel border border-line bg-raised p-3 text-ink shadow-raise">
        <Dialog className="grid gap-2 outline-none" aria-label={label}>
          <fieldset className="grid gap-2">
            <legend className="text-[13px] font-semibold">{label}</legend>
            <div className="flex flex-wrap gap-1.5">
              {hueOrder.map((hue) => (
                <Button
                  key={hue}
                  aria-label={names[hue]}
                  aria-pressed={tag.hue === hue}
                  onPress={() => {
                    onColour(hue)
                  }}
                  className="size-7 rounded-full outline-none ring-offset-2 ring-offset-raised aria-pressed:ring-2 aria-pressed:ring-ink focus-visible:ring-2 focus-visible:ring-accent"
                  style={swatchStyle(hue)}
                />
              ))}
            </div>
          </fieldset>
        </Dialog>
      </Popover>
    </DialogTrigger>
  )
}

export const DocumentTags = ({
  tags,
  editable,
  suggestions,
  onChange,
  onColour,
}: DocumentTagsProps) => {
  const { t } = useLingui()
  const listId = useId()
  const [typed, setTyped] = useState('')
  const [editing, setEditing] = useState(false)
  const changing = editable && editing
  // The control pressed is replaced, so the focus goes where the member's next keys belong (NFR-020).
  const field = useRef<HTMLInputElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const opened = useRef(false)
  useEffect(() => {
    if (changing) {
      field.current?.focus()
      opened.current = true
    } else if (opened.current) {
      toggle.current?.focus()
      opened.current = false
    }
  }, [changing])
  if (!editable && tags.length === 0) return null
  const names = tags.map((each) => each.name)
  const add = () => {
    const name = typed.trim()
    if (name === '' || names.includes(name.toLowerCase())) return
    onChange([...names, name])
    setTyped('')
  }
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {tags.length === 0 ? null : (
        <ul aria-label={t`Tags`} className="flex flex-wrap items-center gap-1.5">
          {tags.map((tag) => {
            const name = tag.name
            return (
              <li
                key={tag.name}
                className="inline-flex items-center rounded-full text-[12px]"
                style={hueStyle(tag.hue)}
              >
                {changing ? (
                  <>
                    <ColourPicker
                      tag={tag}
                      onColour={(hue) => {
                        onColour(tag.name, hue)
                      }}
                    />
                    <Button
                      aria-label={t`Remove the tag ${name}`}
                      onPress={() => {
                        onChange(names.filter((each) => each !== tag.name))
                      }}
                      className="grid size-6 place-items-center rounded-full outline-none hover:bg-ink/10 focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <X size={12} aria-hidden />
                    </Button>
                  </>
                ) : (
                  <span className="px-2 py-0.5">
                    <EmojiText text={tag.name} />
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {!editable ? null : changing ? (
        <>
          <input
            ref={field}
            aria-label={t`Add a tag`}
            placeholder={t`Add a tag`}
            list={listId}
            value={typed}
            maxLength={40}
            onChange={(event) => {
              setTyped(event.currentTarget.value)
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return
              event.preventDefault()
              add()
            }}
            className="min-h-6 w-36 rounded-full border border-dashed border-control bg-transparent px-2 text-[12px] text-ink outline-none placeholder:text-muted focus-visible:border-solid focus-visible:ring-2 focus-visible:ring-accent"
          />
          <datalist id={listId}>
            {suggestions
              .filter((each) => !names.includes(each))
              .map((each) => (
                <option key={each} value={each}>
                  {each}
                </option>
              ))}
          </datalist>
          <span className="sr-only">
            <Trans>Press Enter to add it.</Trans>
          </span>
          <Button
            onPress={() => {
              setEditing(false)
              setTyped('')
            }}
            className={quiet}
          >
            <Check size={14} aria-hidden />
            <Trans>Done</Trans>
          </Button>
        </>
      ) : tags.length === 0 ? (
        <Button
          ref={toggle}
          onPress={() => {
            setEditing(true)
          }}
          className={quiet}
        >
          <TagIcon size={14} aria-hidden />
          <Trans>Add tags</Trans>
        </Button>
      ) : (
        <Button
          ref={toggle}
          aria-label={t`Edit tags`}
          onPress={() => {
            setEditing(true)
          }}
          className={`${quiet} size-6 justify-center px-0`}
        >
          <Pencil size={13} aria-hidden />
        </Button>
      )}
    </div>
  )
}
