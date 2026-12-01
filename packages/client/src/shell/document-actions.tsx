// What may be done to a document, beside its title: sharing it, pinning and following it, its history, its
// outputs, git, locking, archiving and the trash; and, for everyone, the notice of an archived or trashed document
// with what may be done (FR-A-15 to FR-A-17, FR-B-07 to FR-B-09). Containers (frontend.md §2).
import type { DocumentStatus, DocumentView, NewLock } from '@homelab/contract/content'
import type { Hue } from '@homelab/contract/tags'
import { Trans, useLingui } from '@lingui/react/macro'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import {
  Archive,
  Bell,
  Download,
  Ellipsis,
  GitBranch,
  Globe,
  History,
  Lock,
  Pin,
  Printer,
  Trash2,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import {
  Button,
  Menu,
  MenuItem,
  MenuTrigger,
  Popover,
  Separator,
  ToggleButton,
  type Key,
} from 'react-aria-components'
import { api } from '../api/client.ts'
import { action, iconButton, iconToggle, menuDivider, actionItem } from '../ui/styles.ts'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { AccessDialog } from '../views/access/access-dialogs.tsx'
import { StatusNotice } from '../views/lifecycle.tsx'
import { LockDialog, LockNotice } from '../views/lock.tsx'
import { lockKey } from '../views/lock-data.ts'
import { PublicLinkPanel } from '../views/sharing.tsx'
import { DocumentPermissionsDialog } from './access.tsx'
import { useLocal } from './capabilities.ts'
import { DocumentHistoryDialog } from './document-history.tsx'
import { DocumentTags } from '../views/tags.tsx'
import { pinKey } from '../views/home-data.ts'
import { subscriptionKey } from '../views/notifications-data.ts'
import { lifecycleKeys, shareKey, statuses } from './tree-data.ts'

const PublicLinkDialog = ({
  document,
  isOpen,
  onClose,
}: {
  readonly document: DocumentView
  readonly isOpen: boolean
  readonly onClose: () => void
}) => {
  const { t } = useLingui()
  const queryClient = useQueryClient()
  const [copied, setCopied] = useState(false)
  const key = shareKey(document.id)
  const live = useQuery({
    queryKey: key,
    queryFn: async () => api.documentShare(document.id),
    enabled: isOpen,
  })
  const create = useMutation({
    mutationFn: async () => api.share(document.id),
    onSuccess: async (link) => {
      queryClient.setQueryData(key, { link })
      await queryClient.invalidateQueries({ queryKey: ['shares'] })
    },
  })
  const revoke = useMutation({
    mutationFn: async (id: string) => api.revokeShare(id),
    onSuccess: async () => {
      queryClient.setQueryData(key, { link: null })
      await queryClient.invalidateQueries({ queryKey: ['shares'] })
    },
  })
  const link = live.data?.link ?? undefined
  const error = live.error ?? create.error ?? revoke.error
  const title = document.title
  return (
    <AccessDialog heading={t`Public link of ${title}`} isOpen={isOpen} onClose={onClose}>
      {live.isPending && isOpen ? (
        <Loading />
      ) : (
        <PublicLinkPanel
          {...(link === undefined ? {} : { link })}
          origin={window.location.origin}
          onCreate={() => {
            create.mutate()
          }}
          onCopy={(url) => {
            void navigator.clipboard.writeText(url).then(() => {
              setCopied(true)
            })
          }}
          onRevoke={() => {
            if (link !== undefined) revoke.mutate(link.id)
          }}
          {...(error === null ? {} : { error })}
        />
      )}
      <output className="text-[13px] text-muted">
        {copied ? <Trans>Link copied.</Trans> : null}
      </output>
    </AccessDialog>
  )
}

// The actions on a document, beside its title (the critique of 2026-12-01): sharing it, for an editor; pinning and
// following it, for whoever reads it (FR-E-12, FR-E-10); and one menu, grouped, for the rest: its history, taking it
// away (FR-B-24), connecting it to git and locking it, archiving it and moving it to the trash, last. A template has
// only its history and its outputs (FR-B-12); a document in the trash only its history.
export const DocumentActions = ({
  document,
  onConnect,
}: {
  readonly document: DocumentView
  // Offered when the member may connect the document's subtree to git and it is not yet (FR-G-01).
  readonly onConnect?: () => void
}) => {
  const { t } = useLingui()
  const queryClient = useQueryClient()
  const [sharing, setSharing] = useState<Key>()
  const [locking, setLocking] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const active = document.status === statuses.active && !document.template
  const lock = useMutation({
    mutationFn: async (asked: NewLock) => api.lock(document.id, asked),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: lockKey(document.id) }),
  })
  const followKey = subscriptionKey(document.id)
  const followed = useQuery({
    queryKey: followKey,
    queryFn: async () => api.subscription(document.id),
    enabled: active,
  })
  const follow = useMutation({
    mutationFn: async (following: boolean) => api.follow(document.id, following),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: followKey }),
  })
  const following = followed.data?.subscribed === true
  const pinned = useQuery({
    queryKey: pinKey(document.id),
    queryFn: async () => api.pinned(document.id),
    enabled: active,
  })
  const pin = useMutation({
    mutationFn: async (pinning: boolean) => api.pin(document.id, pinning),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: pinKey(document.id) })
      await queryClient.invalidateQueries({ queryKey: ['home'] })
    },
  })
  const isPinned = pinned.data?.pinned === true
  const change = useMutation({
    mutationFn: async (status: DocumentStatus) => api.setStatus(document.id, status),
    onSuccess: async () => {
      for (const queryKey of lifecycleKeys(document.id))
        await queryClient.invalidateQueries({ queryKey })
    },
  })
  // No permissions or public links alone in the desktop app (FR-G-23).
  const local = useLocal()
  const editing = active && document.editable
  const shares = editing && !local
  const locks = editing && (document.lock === null || document.lock.mine)
  const outputs = document.status !== statuses.trashed
  return (
    <div className="flex shrink-0 items-center gap-1 print:hidden">
      {shares ? (
        <MenuTrigger>
          <Button className={action}>
            <Users size={16} aria-hidden />
            <Trans>Share</Trans>
          </Button>
          <Popover className="min-w-44 rounded-panel border border-line bg-raised p-1 text-ink shadow-raise">
            <Menu
              className="outline-none"
              onAction={(key) => {
                setSharing(key)
              }}
            >
              <MenuItem id="permissions" className={actionItem}>
                <Lock size={16} aria-hidden />
                <Trans>Permissions…</Trans>
              </MenuItem>
              <MenuItem id="link" className={actionItem}>
                <Globe size={16} aria-hidden />
                <Trans>Public link…</Trans>
              </MenuItem>
            </Menu>
          </Popover>
        </MenuTrigger>
      ) : null}
      {active ? (
        <>
          <ToggleButton
            aria-label={t`Pin`}
            isSelected={isPinned}
            onChange={(pinning) => {
              pin.mutate(pinning)
            }}
            className={iconToggle}
          >
            <Pin size={18} aria-hidden />
          </ToggleButton>
          <ToggleButton
            aria-label={t`Follow changes`}
            isSelected={following}
            onChange={(followingNow) => {
              follow.mutate(followingNow)
            }}
            className={iconToggle}
          >
            <Bell size={18} aria-hidden />
          </ToggleButton>
        </>
      ) : null}
      <MenuTrigger>
        <Button aria-label={t`More actions`} className={iconButton}>
          <Ellipsis size={18} aria-hidden />
        </Button>
        <Popover className="min-w-52 rounded-panel border border-line bg-raised p-1 text-ink shadow-raise">
          <Menu
            className="outline-none"
            onAction={(key) => {
              if (key === 'history') setHistoryOpen(true)
              else if (key === 'print') window.print()
              else if (key === 'git') onConnect?.()
              else if (key === 'lock') setLocking(true)
              else if (key === 'archive') change.mutate(statuses.archived)
              else if (key === 'trash') change.mutate(statuses.trashed)
            }}
          >
            <MenuItem id="history" className={actionItem}>
              <History size={16} aria-hidden />
              <Trans>History…</Trans>
            </MenuItem>
            {outputs ? (
              <>
                <Separator className={menuDivider} />
                <MenuItem
                  id="export"
                  href={api.documentExportAddress(document.id)}
                  download
                  className={actionItem}
                >
                  <Download size={16} aria-hidden />
                  <Trans>Export as HTML</Trans>
                </MenuItem>
                <MenuItem id="print" className={actionItem}>
                  <Printer size={16} aria-hidden />
                  <Trans>Print</Trans>
                </MenuItem>
              </>
            ) : null}
            {onConnect !== undefined || locks ? <Separator className={menuDivider} /> : null}
            {onConnect === undefined ? null : (
              <MenuItem id="git" className={actionItem}>
                <GitBranch size={16} aria-hidden />
                <Trans>Connect to git…</Trans>
              </MenuItem>
            )}
            {locks ? (
              <MenuItem id="lock" className={actionItem}>
                <Lock size={16} aria-hidden />
                {document.lock === null ? <Trans>Lock…</Trans> : <Trans>Extend the lock…</Trans>}
              </MenuItem>
            ) : null}
            {editing ? (
              <>
                <Separator className={menuDivider} />
                <MenuItem id="archive" className={actionItem}>
                  <Archive size={16} aria-hidden />
                  <Trans>Archive</Trans>
                </MenuItem>
                <MenuItem id="trash" className={`${actionItem} text-danger`}>
                  <Trash2 size={16} aria-hidden />
                  <Trans>Move to trash</Trans>
                </MenuItem>
              </>
            ) : null}
          </Menu>
        </Popover>
      </MenuTrigger>
      <DocumentHistoryDialog
        document={document}
        isOpen={historyOpen}
        onClose={() => {
          setHistoryOpen(false)
        }}
      />
      <LockDialog
        isOpen={locking}
        extending={document.lock !== null}
        onClose={() => {
          setLocking(false)
        }}
        onLock={(asked) => {
          lock.mutate(asked)
        }}
      />
      {lock.isError || change.isError ? <ErrorNotice error={lock.error ?? change.error} /> : null}
      {shares ? (
        <>
          <DocumentPermissionsDialog
            documentId={document.id}
            title={document.title}
            canChange
            isOpen={sharing === 'permissions'}
            onClose={() => {
              setSharing(undefined)
            }}
          />
          <PublicLinkDialog
            document={document}
            isOpen={sharing === 'link'}
            onClose={() => {
              setSharing(undefined)
            }}
          />
        </>
      ) : null}
    </div>
  )
}

// A document's lock, said above it, ended by its editor or a collection administrator (FR-C-16).
export const DocumentLockNotice = ({ document }: { readonly document: DocumentView }) => {
  const queryClient = useQueryClient()
  const end = useMutation({
    mutationFn: async () => api.unlock(document.id),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: lockKey(document.id) }),
  })
  if (document.lock === null) return null
  return (
    <>
      <LockNotice
        lock={document.lock}
        onEnd={() => {
          end.mutate()
        }}
      />
      {end.isError ? <ErrorNotice error={end.error} /> : null}
    </>
  )
}

// The notice of an archived or trashed document, with restoring and deleting for whoever may.
export const DocumentStatusNotice = ({ document }: { readonly document: DocumentView }) => {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const own = document.ownStatus !== statuses.active
  const restore = useMutation({
    mutationFn: async () => api.setStatus(document.id, statuses.active),
    onSuccess: async () => {
      for (const queryKey of lifecycleKeys(document.id))
        await queryClient.invalidateQueries({ queryKey })
    },
  })
  const remove = useMutation({
    mutationFn: async () => api.deleteDocument(document.id),
    onSuccess: async () => {
      for (const queryKey of lifecycleKeys(document.id))
        await queryClient.invalidateQueries({ queryKey })
      await navigate({ to: '/trash' })
    },
  })
  return (
    <StatusNotice
      status={document.status}
      own={own}
      editable={document.editable}
      onRestore={() => {
        restore.mutate()
      }}
      onDelete={() => {
        remove.mutate()
      }}
    />
  )
}

// A document's tags: an editor changes them and their colours; everyone sees them (FR-B-10).
export const DocumentTagsBar = ({ document }: { readonly document: DocumentView }) => {
  const queryClient = useQueryClient()
  const inUse = useQuery({ queryKey: ['tags'], queryFn: api.tags, enabled: document.editable })
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['document'] })
    await queryClient.invalidateQueries({ queryKey: ['tags'] })
  }
  const change = useMutation({
    mutationFn: async (tags: readonly string[]) => api.setTags(document.id, tags),
    onSuccess: refresh,
  })
  const colour = useMutation({
    mutationFn: async ({ name, hue }: { readonly name: string; readonly hue: Hue }) =>
      api.colourTag(name, hue),
    onSuccess: refresh,
  })
  return (
    <>
      <DocumentTags
        tags={document.tags}
        editable={document.editable && document.status === statuses.active}
        suggestions={inUse.data?.tags.map((each) => each.name) ?? []}
        onChange={(tags) => {
          change.mutate(tags)
        }}
        onColour={(name, hue) => {
          colour.mutate({ name, hue })
        }}
      />
      {change.isError ? <ErrorNotice error={change.error} /> : null}
    </>
  )
}
