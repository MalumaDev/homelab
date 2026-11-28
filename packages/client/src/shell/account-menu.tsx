// The member's own menu: who they are, their language, theme, layout and long titles, their public links, the
// About page, and signing out (FR-G-13, FR-F-10, FR-F-11, FR-F-12, FR-A-18, FR-A-05); for administrators, the
// workspace's emoji icons (FR-B-20) and the audit (FR-D-11), until administration has a page of its own (S9).
// A view: it receives the member and reports choices; the shell route talks to the server.
import {
  density as densities,
  theme as themes,
  titles as titleChoices,
  type Density,
  type Language,
  type Me,
  type Theme,
  type Titles,
} from '@homelab/contract/identity'
import { Trans, useLingui } from '@lingui/react/macro'
import {
  Button,
  Dialog,
  DialogTrigger,
  Heading,
  Link,
  Popover,
  SwitchButton,
  SwitchField,
  ToggleButton,
  ToggleButtonGroup,
} from 'react-aria-components'
import { segment, segments } from '../ui/styles.ts'
import {
  FolderOpen,
  GitBranch,
  Globe,
  Inbox,
  Info,
  Bot,
  KeyRound,
  LockKeyhole,
  Lock,
  Palette,
  ScrollText,
  Users,
} from 'lucide-react'
import { useId, type ReactNode } from 'react'

interface AccountMenuProps {
  readonly me: Me
  readonly onLanguage: (language: Language) => void
  readonly onTheme: (theme: Theme) => void
  readonly onTitles: (titles: Titles) => void
  readonly onDensity: (density: Density) => void
  readonly onSignOut: () => void
  // Whether emoji icons are on, and turning them on or off: administrators only.
  readonly emoji?: boolean
  readonly onEmoji?: (on: boolean) => void
  // Whether making a personal collection shared waits for an administrator (FR-B-21): administrators only.
  readonly sharingApproval?: boolean
  readonly onSharingApproval?: (on: boolean) => void
  // The desktop app's local mode: no public links, members, groups, personal collections of others, requests or
  // signing out, for one person alone (FR-G-23).
  readonly local?: boolean
}

const Toggle = ({
  isSelected,
  onChange,
  children,
}: {
  readonly isSelected: boolean
  readonly onChange: (on: boolean) => void
  readonly children: ReactNode
}) => (
  <SwitchField isSelected={isSelected} onChange={onChange}>
    <SwitchButton className="group flex items-center gap-2 text-[13px] font-semibold text-ink">
      <span className="flex h-5 w-9 shrink-0 items-center rounded-full border border-control bg-sunken p-0.5 group-data-selected:bg-accent group-data-focus-visible:ring-2 group-data-focus-visible:ring-accent">
        <span className="size-3.5 rounded-full bg-ink transition-transform group-data-selected:translate-x-4 group-data-selected:bg-on-accent motion-reduce:transition-none" />
      </span>
      {children}
    </SwitchButton>
  </SwitchField>
)

const initials = (name: string): string =>
  name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase()

export const AccountMenu = ({
  me,
  onLanguage,
  onTheme,
  onTitles,
  onDensity,
  onSignOut,
  emoji = false,
  onEmoji,
  sharingApproval = true,
  onSharingApproval,
  local = false,
}: AccountMenuProps) => {
  const { t } = useLingui()
  const themeLabelId = useId()
  const densityLabelId = useId()
  const themeLabel: Readonly<Record<Theme, string>> = {
    light: t`Light`,
    dark: t`Dark`,
    device: t`Device`,
  }
  const densityLabel: Readonly<Record<Density, string>> = {
    comfortable: t`Comfortable`,
    compact: t`Compact`,
  }
  return (
    <DialogTrigger>
      <Button
        aria-label={t`Account: ${me.name}`}
        className="grid size-[30px] place-items-center rounded-full border border-control bg-selection text-xs font-semibold text-ink"
      >
        {initials(me.name)}
      </Button>
      <Popover
        placement="bottom end"
        className="w-[min(20rem,calc(100vw-32px))] rounded-panel border border-line bg-raised text-ink shadow-raise"
      >
        <Dialog className="outline-none">
          {({ close }) => (
            <>
              <div className="grid border-b border-line p-3">
                <Heading slot="title" className="text-[15px] font-semibold">
                  {me.name}
                </Heading>
                {me.email === null ? null : (
                  <span className="text-[13px] text-muted">{me.email}</span>
                )}
              </div>
              <div className="grid gap-3.5 p-3">
                <label className="grid gap-1 text-[13px] font-semibold">
                  <Trans>Language</Trans>
                  <select
                    value={me.language}
                    onChange={(event) => {
                      onLanguage(event.currentTarget.value === 'it' ? 'it' : 'en')
                    }}
                    className="min-h-8 w-full rounded-control border border-control bg-raised px-2 text-sm font-normal text-ink"
                  >
                    <option value="en">{t`English`}</option>
                    <option value="it">{t`Italian`}</option>
                  </select>
                </label>
                <div className="grid gap-1">
                  <span id={themeLabelId} className="text-[13px] font-semibold">
                    <Trans>Theme</Trans>
                  </span>
                  <ToggleButtonGroup
                    aria-labelledby={themeLabelId}
                    selectionMode="single"
                    disallowEmptySelection
                    selectedKeys={[me.theme]}
                    onSelectionChange={(keys) => {
                      const [chosen] = [...keys]
                      const theme = themes.safeParse(chosen).data
                      if (theme !== undefined) onTheme(theme)
                    }}
                    className={segments}
                  >
                    {themes.options.map((key) => (
                      <ToggleButton key={key} id={key} className={segment}>
                        {themeLabel[key]}
                      </ToggleButton>
                    ))}
                  </ToggleButtonGroup>
                </div>
                <div className="grid gap-1">
                  <span id={densityLabelId} className="text-[13px] font-semibold">
                    <Trans>Layout</Trans>
                  </span>
                  <ToggleButtonGroup
                    aria-labelledby={densityLabelId}
                    selectionMode="single"
                    disallowEmptySelection
                    selectedKeys={[me.density]}
                    onSelectionChange={(keys) => {
                      const [chosen] = [...keys]
                      const density = densities.safeParse(chosen).data
                      if (density !== undefined) onDensity(density)
                    }}
                    className={segments}
                  >
                    {densities.options.map((key) => (
                      <ToggleButton key={key} id={key} className={segment}>
                        {densityLabel[key]}
                      </ToggleButton>
                    ))}
                  </ToggleButtonGroup>
                </div>
                <Toggle
                  isSelected={me.titles === 'wrap'}
                  onChange={(wrap) => {
                    onTitles(wrap ? titleChoices.enum.wrap : titleChoices.enum.cut)
                  }}
                >
                  <Trans>Wrap long titles in the tree</Trans>
                </Toggle>
                {me.isAdmin && onEmoji !== undefined ? (
                  <Toggle isSelected={emoji} onChange={onEmoji}>
                    <Trans>Emoji icons for everyone</Trans>
                  </Toggle>
                ) : null}
                {me.isAdmin && onSharingApproval !== undefined && !local ? (
                  <Toggle isSelected={sharingApproval} onChange={onSharingApproval}>
                    <Trans>Approve before a personal collection is made shared</Trans>
                  </Toggle>
                ) : null}
              </div>
              <div className="grid gap-2 border-t border-line px-3 py-2">
                {local ? null : (
                  <Link
                    // Chosen, the menu closes: open, it would cover the page it leads to.
                    onPress={close}
                    href="/links"
                    className="flex min-h-9 items-center gap-2 rounded-control px-2 text-sm text-ink outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <Globe size={16} aria-hidden />
                    <Trans>Your public links</Trans>
                  </Link>
                )}
                <Link
                  onPress={close}
                  href="/credentials"
                  className="flex min-h-9 items-center gap-2 rounded-control px-2 text-sm text-ink outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <KeyRound size={16} aria-hidden />
                  <Trans>Your git credentials</Trans>
                </Link>
                <Link
                  onPress={close}
                  href="/tokens"
                  className="flex min-h-9 items-center gap-2 rounded-control px-2 text-sm text-ink outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Bot size={16} aria-hidden />
                  <Trans>Your agent tokens</Trans>
                </Link>
                {me.hasPassword ? (
                  <Link
                    onPress={close}
                    href="/password"
                    className="flex min-h-9 items-center gap-2 rounded-control px-2 text-sm text-ink outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <LockKeyhole size={16} aria-hidden />
                    <Trans>Change your password</Trans>
                  </Link>
                ) : null}
                {me.isAdmin && !local ? (
                  <Link
                    onPress={close}
                    href="/admin/members"
                    className="flex min-h-9 items-center gap-2 rounded-control px-2 text-sm text-ink outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <Users size={16} aria-hidden />
                    <Trans>Members and groups</Trans>
                  </Link>
                ) : null}
                {me.isAdmin ? (
                  <Link
                    onPress={close}
                    href="/admin/collections"
                    className="flex min-h-9 items-center gap-2 rounded-control px-2 text-sm text-ink outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <FolderOpen size={16} aria-hidden />
                    <Trans>Collections</Trans>
                  </Link>
                ) : null}
                {me.isAdmin && !local ? (
                  <Link
                    onPress={close}
                    href="/admin/personal"
                    className="flex min-h-9 items-center gap-2 rounded-control px-2 text-sm text-ink outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <Lock size={16} aria-hidden />
                    <Trans>Personal collections</Trans>
                  </Link>
                ) : null}
                {me.isAdmin ? (
                  <Link
                    onPress={close}
                    href="/admin/appearance"
                    className="flex min-h-9 items-center gap-2 rounded-control px-2 text-sm text-ink outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <Palette size={16} aria-hidden />
                    <Trans>Appearance</Trans>
                  </Link>
                ) : null}
                {me.isAdmin ? (
                  <Link
                    onPress={close}
                    href="/admin/git"
                    className="flex min-h-9 items-center gap-2 rounded-control px-2 text-sm text-ink outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <GitBranch size={16} aria-hidden />
                    <Trans>Git bindings and SSH hosts</Trans>
                  </Link>
                ) : null}
                {me.isAdmin ? (
                  <Link
                    onPress={close}
                    href="/admin/audit"
                    className="flex min-h-9 items-center gap-2 rounded-control px-2 text-sm text-ink outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <ScrollText size={16} aria-hidden />
                    <Trans>Audit</Trans>
                  </Link>
                ) : null}
                {me.isAdmin && !local ? (
                  <Link
                    onPress={close}
                    href="/admin/requests"
                    className="flex min-h-9 items-center gap-2 rounded-control px-2 text-sm text-ink outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <Inbox size={16} aria-hidden />
                    <Trans>Requests</Trans>
                  </Link>
                ) : null}
                <Link
                  onPress={close}
                  href="/about"
                  className="flex min-h-9 items-center gap-2 rounded-control px-2 text-sm text-ink outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Info size={16} aria-hidden />
                  <Trans>About</Trans>
                </Link>
                {local ? null : (
                  <Button
                    onPress={onSignOut}
                    className="min-h-9 w-full rounded-control border border-control bg-transparent text-sm font-medium text-ink hover:bg-sunken"
                  >
                    <Trans>Sign out</Trans>
                  </Button>
                )}
              </div>
            </>
          )}
        </Dialog>
      </Popover>
    </DialogTrigger>
  )
}
