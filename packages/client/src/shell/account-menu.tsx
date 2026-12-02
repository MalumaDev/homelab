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

// A group's name in the menu, as the sidebar names its groups.
// Inset, it lines up with the links' text; a group after another stands apart from it.
const MenuSection = ({
  children,
  inset = false,
}: {
  readonly children: ReactNode
  readonly inset?: boolean
}) => (
  <span
    className={`${inset ? 'px-2' : ''} mt-2 text-[12px] font-semibold tracking-wide text-muted uppercase first:mt-0`}
  >
    {children}
  </span>
)

// A page the menu leads to; chosen, the menu closes: open, it would cover the page.
const MenuLink = ({
  href,
  icon,
  onPress,
  children,
}: {
  readonly href: string
  // The link's icon, drawn at 16 px in the muted ink.
  readonly icon: ReactNode
  readonly onPress: () => void
  readonly children: ReactNode
}) => (
  <Link
    onPress={onPress}
    href={href}
    className="flex min-h-8 items-center gap-2 rounded-control px-2 text-sm text-ink outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"
  >
    <span aria-hidden className="grid shrink-0 text-muted [&>svg]:size-4">
      {icon}
    </span>
    {children}
  </Link>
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
        // Two columns where there is room, the member's preferences beside where to go; never taller than the
        // window, scrolling within (the owner's live session of 2026-12-01: the menu ran off the screen).
        className={`${me.isAdmin ? 'w-[min(40rem,calc(100vw-32px))]' : 'w-[min(36rem,calc(100vw-32px))]'} max-h-[calc(100dvh-72px)] overflow-y-auto rounded-panel border border-line bg-raised text-ink shadow-raise`}
      >
        <Dialog className="outline-none">
          {({ close }) => (
            <>
              <div className="flex flex-wrap items-baseline gap-x-2 border-b border-line px-4 py-3">
                <Heading slot="title" className="m-0 text-[15px] font-semibold">
                  {me.name}
                </Heading>
                {me.email === null ? null : (
                  <span className="text-[13px] text-muted">{me.email}</span>
                )}
              </div>
              <div className="grid gap-x-6 gap-y-4 p-4 sm:grid-cols-2">
                <div className="grid content-start gap-3.5">
                  <MenuSection>
                    <Trans>Preferences</Trans>
                  </MenuSection>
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
                  {/* What an administrator sets for everyone, apart from the member's own. */}
                  {me.isAdmin && (onEmoji !== undefined || onSharingApproval !== undefined) ? (
                    <MenuSection>
                      <Trans>For everyone</Trans>
                    </MenuSection>
                  ) : null}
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
                <nav aria-label={t`Account`} className="grid content-start gap-0.5">
                  <MenuSection inset>
                    <Trans>Your account</Trans>
                  </MenuSection>
                  {local ? null : (
                    <MenuLink href="/links" icon={<Globe />} onPress={close}>
                      <Trans>Your public links</Trans>
                    </MenuLink>
                  )}
                  <MenuLink href="/credentials" icon={<KeyRound />} onPress={close}>
                    <Trans>Your git credentials</Trans>
                  </MenuLink>
                  <MenuLink href="/tokens" icon={<Bot />} onPress={close}>
                    <Trans>Your agent tokens</Trans>
                  </MenuLink>
                  {me.hasPassword ? (
                    <MenuLink href="/password" icon={<LockKeyhole />} onPress={close}>
                      <Trans>Change your password</Trans>
                    </MenuLink>
                  ) : null}
                  {me.isAdmin ? (
                    <MenuSection inset>
                      <Trans>Administration</Trans>
                    </MenuSection>
                  ) : null}
                  {me.isAdmin && !local ? (
                    <MenuLink href="/admin/members" icon={<Users />} onPress={close}>
                      <Trans>Members and groups</Trans>
                    </MenuLink>
                  ) : null}
                  {me.isAdmin ? (
                    <MenuLink href="/admin/collections" icon={<FolderOpen />} onPress={close}>
                      <Trans>Collections</Trans>
                    </MenuLink>
                  ) : null}
                  {me.isAdmin && !local ? (
                    <MenuLink href="/admin/personal" icon={<Lock />} onPress={close}>
                      <Trans>Personal collections</Trans>
                    </MenuLink>
                  ) : null}
                  {me.isAdmin ? (
                    <MenuLink href="/admin/appearance" icon={<Palette />} onPress={close}>
                      <Trans>Appearance</Trans>
                    </MenuLink>
                  ) : null}
                  {me.isAdmin ? (
                    <MenuLink href="/admin/git" icon={<GitBranch />} onPress={close}>
                      <Trans>Git bindings and SSH hosts</Trans>
                    </MenuLink>
                  ) : null}
                  {me.isAdmin ? (
                    <MenuLink href="/admin/audit" icon={<ScrollText />} onPress={close}>
                      <Trans>Audit</Trans>
                    </MenuLink>
                  ) : null}
                  {me.isAdmin && !local ? (
                    <MenuLink href="/admin/requests" icon={<Inbox />} onPress={close}>
                      <Trans>Requests</Trans>
                    </MenuLink>
                  ) : null}
                </nav>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-2">
                <MenuLink href="/about" icon={<Info />} onPress={close}>
                  <Trans>About</Trans>
                </MenuLink>
                {local ? null : (
                  <Button
                    onPress={onSignOut}
                    className="min-h-8 rounded-control border border-control bg-transparent px-3 text-sm font-medium text-ink outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"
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
