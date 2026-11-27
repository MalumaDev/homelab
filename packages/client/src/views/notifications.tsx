// The bell and its panel, as in the agreed prototype (FR-E-07, FR-E-09): how many are unread on the bell; each
// notification's sentence with its document's link and how long ago, the unread ones marked; one read when
// followed, all marked read at once; the empty state. A view.
import type { Notification, NotificationList } from '@homelab/contract/notifications'
import { Trans, useLingui } from '@lingui/react/macro'
import { Bell } from 'lucide-react'
import { Button, Dialog, DialogTrigger, Heading, Link, Popover } from 'react-aria-components'
import { EmojiText } from '../ui/emoji-text.tsx'
import { iconButton } from '../ui/styles.ts'
import { hrefOf, timeAgo } from './notifications-data.ts'

interface NotificationsMenuProps {
  readonly list: NotificationList | undefined
  readonly onRead: (notificationId: string) => void
  readonly onReadAll: () => void
  // When the list was read, for how long ago.
  readonly now: Date
}

const Sentence = ({
  notification,
  onRead,
}: {
  readonly notification: Notification
  readonly onRead: () => void
}) => {
  const { t } = useLingui()
  const who = notification.actor?.name ?? t`Someone`
  const title = notification.about.title
  const link = (
    <Link
      href={hrefOf(notification)}
      onPress={onRead}
      className="text-accent underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      {title}
    </Link>
  )
  if (notification.kind === 'mention')
    return (
      <Trans>
        {who} mentioned you in {link}
      </Trans>
    )
  if (notification.kind === 'access-request')
    return (
      <Trans>
        {who} asks for access to {link}
      </Trans>
    )
  if (notification.kind === 'access-granted') return <Trans>You can now read {link}</Trans>
  if (notification.kind === 'sharing-request')
    return (
      <Trans>
        {who} asks to make {link} shared
      </Trans>
    )
  if (notification.kind === 'sharing-approved')
    return (
      <Trans>
        {who} approved making {link} shared
      </Trans>
    )
  if (notification.kind === 'sharing-declined')
    return (
      <Trans>
        {who} declined making {link} shared
      </Trans>
    )
  if (notification.kind === 'sharing-done')
    return (
      <Trans>
        {who} made {link} shared
      </Trans>
    )
  if (notification.kind === 'emergency-access')
    return (
      <Trans>
        {who} opened {link} through emergency access
      </Trans>
    )
  if (notification.kind === 'emergency-revoke')
    return (
      <Trans>
        {who} revoked a link of {link} through emergency access
      </Trans>
    )
  // A personal collection given away, archived or restored by an administrator (FR-B-17).
  if (notification.kind === 'collection-given')
    return (
      <Trans>
        {who} gave {link} to a new owner
      </Trans>
    )
  if (notification.kind === 'collection-archived')
    return (
      <Trans>
        {who} archived {link}
      </Trans>
    )
  if (notification.kind === 'collection-restored')
    return (
      <Trans>
        {who} restored {link}
      </Trans>
    )
  // A member's lock ended early by a collection administrator (FR-C-16).
  if (notification.kind === 'lock-ended')
    return (
      <Trans>
        {who} ended your lock on {link}
      </Trans>
    )
  // A local account paused after wrong passwords, told to the administrators (FR-A-24).
  if (notification.kind === 'account-paused')
    return <Trans>The account of {link} is paused after 10 wrong passwords</Trans>
  if (notification.kind === 'comment')
    return (
      <Trans>
        {who} commented on {link}
      </Trans>
    )
  return (
    <Trans>
      {who} changed {link}
    </Trans>
  )
}

export const NotificationsMenu = ({ list, onRead, onReadAll, now }: NotificationsMenuProps) => {
  const { t, i18n } = useLingui()
  const unread = list?.unread ?? 0
  return (
    <DialogTrigger>
      <Button
        aria-label={unread === 0 ? t`Notifications` : t`Notifications, ${unread} unread`}
        className={`${iconButton} relative`}
      >
        <Bell size={18} aria-hidden />
        {unread === 0 ? null : (
          <span
            aria-hidden
            className="absolute -top-1 -right-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[11px] leading-none font-semibold text-on-accent"
          >
            {unread}
          </span>
        )}
      </Button>
      <Popover
        placement="bottom end"
        className="w-[min(24rem,calc(100vw-32px))] rounded-panel border border-line bg-raised text-ink shadow-raise"
      >
        <Dialog className="outline-none">
          {({ close }) => (
            <>
              <div className="flex items-center justify-between gap-3 border-b border-line px-3 py-2.5">
                <Heading slot="title" className="m-0 text-[15px] font-semibold">
                  <Trans>Notifications</Trans>
                </Heading>
                {unread === 0 ? null : (
                  <Button
                    onPress={onReadAll}
                    className="min-h-6 rounded-control px-1 text-[13px] text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <Trans>Mark all as read</Trans>
                  </Button>
                )}
              </div>
              {list === undefined || list.notifications.length === 0 ? (
                <p className="m-0 p-3 text-[14px] text-muted">
                  <Trans>
                    No notifications. Mentions, comments and changes to documents you follow appear
                    here.
                  </Trans>
                </p>
              ) : (
                <ul className="m-0 grid max-h-[22rem] list-none overflow-y-auto p-1">
                  {list.notifications.map((notification) => (
                    <li
                      key={notification.id}
                      className="grid grid-cols-[10px_1fr] gap-2 rounded-control p-2 hover:bg-bg"
                    >
                      <span
                        aria-hidden
                        className={`mt-[7px] size-2 rounded-full ${notification.read ? '' : 'bg-accent'}`}
                      />
                      <div className="grid gap-0.5">
                        <p
                          className={`m-0 text-[14px] ${notification.read ? '' : 'font-semibold'}`}
                        >
                          {notification.read ? null : (
                            <span className="sr-only">{t`Unread`}: </span>
                          )}
                          <Sentence
                            notification={notification}
                            onRead={() => {
                              if (!notification.read) onRead(notification.id)
                              close()
                            }}
                          />
                        </p>
                        {notification.text === null ? null : (
                          <p className="m-0 truncate text-[13px] text-muted">
                            <EmojiText text={notification.text} />
                          </p>
                        )}
                        <time dateTime={notification.createdAt} className="text-[12px] text-muted">
                          {timeAgo(notification.createdAt, i18n.locale, now)}
                        </time>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </Dialog>
      </Popover>
    </DialogTrigger>
  )
}
