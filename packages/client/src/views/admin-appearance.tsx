// The administration's Appearance page, as the agreed prototype draws its tab: an accent colour for each theme, each
// surface's contrast measured as it is typed, refused with the ratio and the surface, a preview, back to the default
// (FR-G-16); the system's name and logo (FR-G-19). A view.
import {
  onAccent,
  surfaces,
  type AccentCheck,
  type Theme,
} from '@homelab/contract/appearance-rules'
import type { Accents, Appearance } from '@homelab/contract/appearance'
import { Trans, useLingui } from '@lingui/react/macro'
import { AlertTriangle, Check, Palette } from 'lucide-react'
import { useId, useState } from 'react'
import { Button, FileTrigger, Form, Input, Label, Text, TextField } from 'react-aria-components'
import { ApiError } from '../api/api.ts'
import { ErrorNotice } from '../ui/feedback.tsx'
import { control, panelCard as card, primary, secondary } from '../ui/styles.ts'
import {
  accentsToSave,
  checksOf,
  defaultDrafts,
  draftsOf,
  failing,
  isColour,
  logoLimit,
  logoTypes,
  ratioText,
  savedAccents,
  savedBrand,
  shownAccent,
  themes,
  type Drafts,
  type Saved,
} from './admin-appearance-data.ts'

export interface AdminAppearanceProps {
  readonly appearance: Appearance
  readonly onAccents: (accents: Accents) => void
  readonly onName: (name: string) => void
  readonly onLogo: (file: File) => void
  readonly onRemoveLogo: () => void
  // What was saved last, said once it is.
  readonly saved?: Saved | undefined
  readonly error?: unknown
}

export const AdminAppearance = ({
  appearance,
  onAccents,
  onName,
  onLogo,
  onRemoveLogo,
  saved,
  error,
}: AdminAppearanceProps) => {
  const { t } = useLingui()
  const [drafts, setDrafts] = useState<Drafts>(draftsOf(appearance.accent))
  const helpId = useId()
  const [name, setName] = useState(appearance.name)
  const [tooLarge, setTooLarge] = useState(false)
  const themeName = (theme: Theme) => (theme === 'light' ? t`Light theme` : t`Dark theme`)
  const surfaceName = (surface: AccentCheck['surface']) =>
    ({
      page: t`on the page`,
      panels: t`on panels`,
      sidebar: t`focus ring on the sidebar`,
      onAccent: t`text on the colour`,
    })[surface]
  const refusals = themes.flatMap((theme) =>
    isColour(drafts[theme])
      ? checksOf(theme, drafts[theme])
          .filter(failing)
          .map(
            (check) =>
              t`${surfaceName(check.surface)} (${themeName(theme).toLowerCase()}): ${ratioText(check.ratio)}:1, needs ${String(check.needs)}:1`,
          )
      : [t`${themeName(theme)}: write the colour as # and six hexadecimal digits.`],
  )
  const logoProblem =
    error instanceof ApiError && error.code === 'logo_type'
      ? t`A logo is a PNG, JPEG or WebP image.`
      : (error instanceof ApiError && error.code === 'logo_too_large') || tooLarge
        ? t`A logo is at most 1 MB.`
        : undefined
  return (
    <section className="grid gap-5">
      <header className="grid gap-1">
        <h1 className="mb-0 flex items-center gap-2">
          <Palette size={22} aria-hidden />
          <Trans>Appearance</Trans>
        </h1>
        <p className="m-0 text-muted">
          <Trans>
            The accent colour: links, primary actions, selection and the focus ring use it. A colour
            that fails WCAG 2.2 AA on a surface is refused.
          </Trans>
        </p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        {themes.map((theme) => {
          const value = drafts[theme]
          const checks = checksOf(theme, value)
          const on = surfaces[theme]
          return (
            <section key={theme} className={card} aria-labelledby={`accent-${theme}`}>
              <h2 id={`accent-${theme}`} className="m-0 text-[15px]">
                {themeName(theme)}
              </h2>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={isColour(value) ? value.toLowerCase() : shownAccent(theme, null)}
                  aria-label={t`Accent colour, ${themeName(theme).toLowerCase()}`}
                  className="h-9 w-12 cursor-pointer rounded-control border border-control bg-raised"
                  onChange={(event) => {
                    setDrafts({ ...drafts, [theme]: event.target.value })
                  }}
                />
                <TextField
                  value={value}
                  onChange={(typed) => {
                    setDrafts({ ...drafts, [theme]: typed.trim() })
                  }}
                  aria-label={t`Accent colour, ${themeName(theme).toLowerCase()}, as hexadecimal`}
                  className="min-w-0 flex-1"
                >
                  <Input spellCheck={false} className={`${control} w-full font-mono`} />
                </TextField>
              </div>
              <ul className="m-0 grid list-none gap-1 p-0 text-[13px]">
                {checks.map((check) => (
                  <li key={check.surface} className="flex flex-wrap items-center gap-2">
                    <span
                      className={`font-mono font-semibold ${failing(check) ? 'text-danger' : ''}`}
                    >
                      {ratioText(check.ratio)}:1
                    </span>
                    <span>{surfaceName(check.surface)}</span>
                    <span className="text-muted">
                      <Trans>needs {String(check.needs)}:1</Trans>
                    </span>
                    {failing(check) ? (
                      <AlertTriangle size={14} className="text-danger" aria-label={t`Fails`} />
                    ) : null}
                  </li>
                ))}
              </ul>
              {checks.length > 0 && !checks.some(failing) ? (
                <figure
                  className="m-0 flex flex-wrap items-center gap-3 rounded-control border border-line p-3 text-[14px]"
                  style={{ background: on.page }}
                  aria-label={t`Preview, ${themeName(theme).toLowerCase()}`}
                >
                  <span
                    className="rounded-control px-3 py-1 font-semibold"
                    style={{ background: value, color: onAccent(value) }}
                  >
                    <Trans>New document</Trans>
                  </span>
                  <span className="underline" style={{ color: value }}>
                    <Trans>A link</Trans>
                  </span>
                  <span
                    className="rounded-control px-2 py-0.5"
                    style={{ outline: `2px solid ${value}`, outlineOffset: 2, color: value }}
                  >
                    <Trans>Focus</Trans>
                  </span>
                </figure>
              ) : null}
            </section>
          )
        })}
      </div>
      {refusals.length > 0 ? (
        <div role="alert" className="grid gap-1 rounded-panel bg-warning p-3 text-[14px]">
          {refusals.map((refusal) => (
            <p key={refusal} className="m-0">
              {refusal}
            </p>
          ))}
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          className={secondary}
          onPress={() => {
            setDrafts(defaultDrafts)
          }}
        >
          <Trans>Back to the default colours</Trans>
        </Button>
        <Button
          className={primary}
          isDisabled={refusals.length > 0}
          onPress={() => {
            onAccents(accentsToSave(drafts))
          }}
        >
          <Trans>Save the colours</Trans>
        </Button>
      </div>
      {saved === savedAccents ? (
        <output className="m-0 flex items-center gap-2 text-[14px]">
          <Check size={16} aria-hidden />
          <Trans>Colours saved for everyone.</Trans>
        </output>
      ) : null}

      <section className={card} aria-labelledby="brand">
        <h2 id="brand" className="m-0 text-[15px]">
          <Trans>Name and logo</Trans>
        </h2>
        <p className="m-0 text-[13px] text-muted">
          <Trans>
            Shown in the top bar, the browser tab, public pages and the page shown once signed out.
          </Trans>
        </p>
        <Form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            onName(name)
          }}
        >
          <TextField
            value={name}
            onChange={setName}
            isRequired
            maxLength={40}
            className="grid min-w-0 flex-1 gap-1"
          >
            <Label className="text-[14px] font-medium">
              <Trans>Name shown</Trans>
            </Label>
            <Input className={`${control} w-full`} />
          </TextField>
          <Button type="submit" className={primary} isDisabled={name.trim() === ''}>
            <Trans>Save the name</Trans>
          </Button>
        </Form>
        <div className="grid gap-1">
          <span className="text-[14px] font-medium">
            <Trans>Logo</Trans>
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {appearance.logo === null ? null : (
              <img
                src={appearance.logo}
                alt={t`The logo in use`}
                width={32}
                height={32}
                className="rounded object-contain"
              />
            )}
            <FileTrigger
              acceptedFileTypes={[...logoTypes]}
              onSelect={(files) => {
                const logo = files?.[0]
                if (logo === undefined) return
                setTooLarge(logo.size > logoLimit)
                if (logo.size <= logoLimit) onLogo(logo)
              }}
            >
              <Button className={secondary} aria-describedby={helpId}>
                <Trans>Choose an image</Trans>
              </Button>
            </FileTrigger>
            {appearance.logo === null ? null : (
              <Button className={secondary} onPress={onRemoveLogo}>
                <Trans>Remove the logo</Trans>
              </Button>
            )}
          </div>
          <Text id={helpId} className="text-[13px] text-muted">
            <Trans>A square PNG, JPEG or WebP image of at most 1 MB; it shows at 22 pixels.</Trans>
          </Text>
          {logoProblem === undefined ? null : (
            <p role="alert" className="m-0 text-[14px] text-danger">
              {logoProblem}
            </p>
          )}
        </div>
        {saved === savedBrand ? (
          <output className="m-0 flex items-center gap-2 text-[14px]">
            <Check size={16} aria-hidden />
            <Trans>Name and logo saved for everyone.</Trans>
          </output>
        ) : null}
      </section>
      {error !== undefined && logoProblem === undefined ? <ErrorNotice error={error} /> : null}
    </section>
  )
}
