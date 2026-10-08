// The icon picker, as in the agreed prototype (FR-B-20): every Lucide icon found by its English name, in
// one of eight colours or none; where an administrator turned emoji on, an emoji tab found by name in the
// member's language, with Twemoji's attribution (decision-20 point 5). A view: it reports the choice.
import type { Icon } from '@homelab/contract/icons'
import type { Hue } from '@homelab/contract/tags'
import { Trans, useLingui } from '@lingui/react/macro'
import { Search } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import {
  Button,
  Dialog,
  DialogTrigger,
  Input,
  Popover,
  SearchField,
  Tab,
  TabList,
  TabPanel,
  Tabs,
} from 'react-aria-components'
import { EmojiImage } from '../ui/emoji-text.tsx'
import { loadEmoji, loadIconNames } from '../ui/icon-names.ts'
import {
  emojiIcon,
  emojiLanguage,
  findEmoji,
  findIcons,
  noHue,
  pickerTab,
  shown,
  symbolIcon,
} from '../ui/icon-search.ts'
import { ItemIcon } from '../ui/item-icon.tsx'
import { choice, group, results, secondary, swatch, tab } from '../ui/styles.ts'
import { TwemojiCredit } from './about.tsx'
import { useHueNames } from './tags.tsx'
import { hueOrder, swatchStyle } from './tags-data.ts'

interface IconPickerProps {
  readonly icon: Icon | null
  // Whether an administrator has turned emoji on.
  readonly emoji: boolean
  readonly onChoose: (icon: Icon | null) => void
}

// A list loaded once per key, when the picker first shows it.
const useLoaded = <Key extends string, Value>(
  load: (key: Key) => Promise<Value>,
  key: Key,
): Value | undefined => {
  const [loaded, setLoaded] = useState<{ key: Key; value: Value }>()
  useEffect(() => {
    let current = true
    void load(key).then((value) => {
      if (current) setLoaded({ key, value })
    })
    return () => {
      current = false
    }
  }, [load, key])
  return loaded?.key === key ? loaded.value : undefined
}

const Finder = ({
  label,
  typed,
  onType,
}: {
  readonly label: string
  readonly typed: string
  readonly onType: (typed: string) => void
}) => (
  <SearchField aria-label={label} value={typed} onChange={onType} className="relative">
    <Search
      size={14}
      aria-hidden
      className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-muted"
    />
    <Input
      placeholder={label}
      className="min-h-8 w-full rounded-control border border-control bg-raised pr-2 pl-7 text-[14px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent [&::-webkit-search-cancel-button]:hidden"
    />
  </SearchField>
)

// What was found: the first ones drawn, or why there is nothing.
const Results = ({
  label,
  typed,
  total,
  children,
}: {
  readonly label: string
  readonly typed: string
  // Undefined while the list loads.
  readonly total: number | undefined
  readonly children: ReactNode
}) => {
  // One height whatever is found, so the popover does not move under the pointer while the member types.
  return (
    <>
      <div className={results}>
        {total === undefined ? (
          <p className="text-[13px] text-muted">…</p>
        ) : total === 0 ? (
          <p className="text-[13px] text-muted">
            <Trans>No icon matches “{typed}”.</Trans>
          </p>
        ) : (
          <fieldset
            aria-label={label}
            className={`${group} grid grid-cols-[repeat(auto-fill,2.25rem)] content-start gap-1`}
          >
            {children}
          </fieldset>
        )}
      </div>
      <p className="min-h-4 text-[12px] text-muted">
        {total !== undefined && total > shown ? (
          <Trans>
            {shown} of {total} shown; type to find the others.
          </Trans>
        ) : null}
      </p>
    </>
  )
}

const ProductIcons = ({ icon, onChoose }: Omit<IconPickerProps, 'emoji'>) => {
  const { t } = useLingui()
  const hues = useHueNames()
  const [typed, setTyped] = useState('')
  const names = useLoaded(loadIconNames, pickerTab.icons)
  const found = names === undefined ? undefined : findIcons(names, typed)
  const current = icon?.kind === 'symbol' ? icon : null
  const hue = current?.hue ?? null
  const colours: readonly (Hue | null)[] = [null, ...hueOrder]
  return (
    <div className="grid gap-2">
      <Finder label={t`Search icons`} typed={typed} onType={setTyped} />
      <Results label={t`Icons`} typed={typed} total={found?.length}>
        {found?.slice(0, shown).map((name) => (
          <Button
            key={name}
            aria-label={name}
            aria-pressed={current?.name === name}
            onPress={() => {
              onChoose(symbolIcon(name, hue))
            }}
            className={choice}
          >
            <ItemIcon icon={symbolIcon(name, null)} folder={false} size={18} />
          </Button>
        ))}
      </Results>
      {current === null ? null : (
        <fieldset aria-label={t`Icon colour`} className={`${group} flex flex-wrap gap-1.5`}>
          {colours.map((each) => (
            <Button
              key={each ?? noHue}
              aria-label={each === null ? t`No colour` : hues[each]}
              aria-pressed={hue === each}
              onPress={() => {
                onChoose({ ...current, hue: each })
              }}
              className={swatch}
              style={each === null ? {} : swatchStyle(each)}
            />
          ))}
        </fieldset>
      )}
    </div>
  )
}

const Emoji = ({ icon, onChoose }: Omit<IconPickerProps, 'emoji'>) => {
  const { t, i18n } = useLingui()
  const [typed, setTyped] = useState('')
  const entries = useLoaded(loadEmoji, emojiLanguage(i18n.locale))
  const found = entries === undefined ? undefined : findEmoji(entries, typed)
  return (
    <div className="grid gap-2">
      <Finder label={t`Search emoji`} typed={typed} onType={setTyped} />
      <Results label={t`Emoji`} typed={typed} total={found?.length}>
        {found?.slice(0, shown).map((entry) => (
          <Button
            key={entry.emoji}
            aria-label={entry.label}
            aria-pressed={icon?.kind === 'emoji' && icon.emoji === entry.emoji}
            onPress={() => {
              onChoose(emojiIcon(entry.emoji))
            }}
            className={`${choice} text-[20px]`}
          >
            <EmojiImage emoji={entry.emoji} />
          </Button>
        ))}
      </Results>
      <p className="text-[12px] text-muted">
        <TwemojiCredit />
      </p>
    </div>
  )
}

export const IconPicker = ({ icon, emoji, onChoose }: IconPickerProps) => {
  const { t } = useLingui()
  return (
    <div className="grid w-[min(20rem,calc(100vw-32px))] gap-2">
      {emoji ? (
        <Tabs defaultSelectedKey={icon?.kind === 'emoji' ? pickerTab.emoji : pickerTab.icons}>
          <TabList
            aria-label={t`Icon`}
            className="mb-2 flex rounded-control border border-control p-0.5"
          >
            <Tab id={pickerTab.icons} className={tab}>
              <Trans>Icons</Trans>
            </Tab>
            <Tab id={pickerTab.emoji} className={tab}>
              <Trans>Emoji</Trans>
            </Tab>
          </TabList>
          <TabPanel id={pickerTab.icons} className="outline-none">
            <ProductIcons icon={icon} onChoose={onChoose} />
          </TabPanel>
          <TabPanel id={pickerTab.emoji} className="outline-none">
            <Emoji icon={icon} onChoose={onChoose} />
          </TabPanel>
        </Tabs>
      ) : (
        <ProductIcons icon={icon} onChoose={onChoose} />
      )}
      {icon === null ? null : (
        <Button
          onPress={() => {
            onChoose(null)
          }}
          className={`${secondary} justify-self-start`}
        >
          <Trans>Remove icon</Trans>
        </Button>
      )}
    </div>
  )
}

// The icon beside a title, a button that opens the picker for whoever may change it (FR-B-20).
export const ChooseIcon = ({
  folder,
  size,
  ...picker
}: IconPickerProps & { readonly folder: boolean; readonly size: number }) => {
  const { t } = useLingui()
  return (
    <DialogTrigger>
      <Button
        aria-label={t`Icon`}
        className="grid shrink-0 place-items-center rounded-control p-0.5 outline-none *:pointer-events-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"
      >
        <ItemIcon icon={picker.icon} folder={folder} size={size} />
      </Button>
      <Popover
        placement="bottom start"
        // Kept below the icon: it grows downward as colours appear, never moving what is under the pointer.
        shouldFlip={false}
        className="rounded-panel border border-line bg-raised p-3 text-ink shadow-raise"
      >
        <Dialog aria-label={t`Icon`} className="outline-none">
          <IconPicker {...picker} />
        </Dialog>
      </Popover>
    </DialogTrigger>
  )
}
