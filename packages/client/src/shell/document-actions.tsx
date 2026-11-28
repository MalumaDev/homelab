// What an editor does to a document besides its permissions: its public link, archiving it and moving it
// to the trash; and, for everyone, the notice of an archived or trashed document with what may be done
// (FR-A-15 to FR-A-17, FR-B-07 to FR-B-09). Containers (frontend.md §2).
import type { DocumentStatus, DocumentView, NewLock } from '@homelab/contract/content'
import type { Hue } from '@homelab/contract/tags'
import { Trans, useLingui } from '@lingui/react/macro'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import {
  Archive,
  Bell,
  BellOff,
  Download,
  Ellipsis,
  Globe,
  Lock,
  Pin,
  PinOff,
  Printer,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { Button, Menu, MenuItem, MenuTrigger, Popover } from 'react-aria-components'
import { api } from '../api/client.ts'
import { action, iconButton } from '../ui/styles.ts'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import { AccessDialog } from '../views/access/access-dialogs.tsx'
import { StatusNotice } from '../views/lifecycle.tsx'
import { LockDialog, LockNotice } from '../views/lock.tsx'
import { lockKey } from '../views/lock-data.ts'
import { PublicLinkPanel } from '../views/sharing.tsx'
import { useLocal } from './capabilities.ts'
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

// The actions on a document: for whoever reads it, following it (FR-E-10); for an editor, its public link, and
// archiving it or moving it to the trash.
export const DocumentActions = ({ document }: { readonly document: DocumentView }) => {
  const { t } = useLingui()
  const queryClient = useQueryClient()
  const [linkOpen, setLinkOpen] = useState(false)
  const [locking, setLocking] = useState(false)
  const lock = useMutation({
    mutationFn: async (asked: NewLock) => api.lock(document.id, asked),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: lockKey(document.id) }),
  })
  const followKey = subscriptionKey(document.id)
  const followed = useQuery({
    queryKey: followKey,
    queryFn: async () => api.subscription(document.id),
  })
  const follow = useMutation({
    mutationFn: async (following: boolean) => api.follow(document.id, following),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: followKey }),
  })
  const following = followed.data?.subscribed === true
  // Pinned to the member's home (FR-E-12).
  const pinned = useQuery({
    queryKey: pinKey(document.id),
    queryFn: async () => api.pinned(document.id),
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
  // No public links alone in the desktop app (FR-G-23).
  const local = useLocal()
  if (document.status !== statuses.active) return null
  const editing = document.editable
  return (
    <>
      {editing && !local ? (
        <Button
          onPress={() => {
            setLinkOpen(true)
          }}
          className={action}
        >
          <Globe size={16} aria-hidden />
          <Trans>Public link</Trans>
        </Button>
      ) : null}
      <MenuTrigger>
        <Button aria-label={t`More actions`} className={iconButton}>
          <Ellipsis size={18} aria-hidden />
        </Button>
        <Popover className="min-w-44 rounded-panel border border-line bg-raised p-1 text-ink shadow-raise">
          <Menu
            className="outline-none"
            onAction={(key) => {
              if (key === 'pin') pin.mutate(!isPinned)
              else if (key === 'lock') setLocking(true)
              else if (key === 'follow') follow.mutate(!following)
              else change.mutate(key === 'trash' ? statuses.trashed : statuses.archived)
            }}
          >
            <MenuItem
              id="pin"
              className="flex cursor-pointer items-center gap-2 rounded-control px-2 py-1.5 text-[14px] outline-none data-[focused]:bg-sunken"
            >
              {isPinned ? <PinOff size={16} aria-hidden /> : <Pin size={16} aria-hidden />}
              {isPinned ? <Trans>Unpin</Trans> : <Trans>Pin</Trans>}
            </MenuItem>
            <MenuItem
              id="follow"
              className="flex cursor-pointer items-center gap-2 rounded-control px-2 py-1.5 text-[14px] outline-none data-[focused]:bg-sunken"
            >
              {following ? <BellOff size={16} aria-hidden /> : <Bell size={16} aria-hidden />}
              {following ? <Trans>Stop following</Trans> : <Trans>Follow changes</Trans>}
            </MenuItem>
            {editing && (document.lock === null || document.lock.mine) ? (
              <MenuItem
                id="lock"
                className="flex cursor-pointer items-center gap-2 rounded-control px-2 py-1.5 text-[14px] outline-none data-[focused]:bg-sunken"
              >
                <Lock size={16} aria-hidden />
                {document.lock === null ? <Trans>Lock…</Trans> : <Trans>Extend the lock…</Trans>}
              </MenuItem>
            ) : null}
            {editing ? (
              <MenuItem
                id="archive"
                className="flex cursor-pointer items-center gap-2 rounded-control px-2 py-1.5 text-[14px] outline-none data-[focused]:bg-sunken"
              >
                <Archive size={16} aria-hidden />
                <Trans>Archive</Trans>
              </MenuItem>
            ) : null}
            {editing ? (
              <MenuItem
                id="trash"
                className="flex cursor-pointer items-center gap-2 rounded-control px-2 py-1.5 text-[14px] text-danger outline-none data-[focused]:bg-sunken"
              >
                <Trash2 size={16} aria-hidden />
                <Trans>Move to trash</Trans>
              </MenuItem>
            ) : null}
          </Menu>
        </Popover>
      </MenuTrigger>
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
      {lock.isError ? <ErrorNotice error={lock.error} /> : null}
      <PublicLinkDialog
        document={document}
        isOpen={editing && linkOpen}
        onClose={() => {
          setLinkOpen(false)
        }}
      />
    </>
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

// What anyone who reads a document may take away (FR-B-24): one HTML file, or the browser's print, which saves
// a PDF; neither for a document in the trash.
export const DocumentOutputs = ({ document }: { readonly document: DocumentView }) =>
  document.status === statuses.trashed ? null : (
    <>
      <a href={api.documentExportAddress(document.id)} download className={action}>
        <Download size={16} aria-hidden />
        <Trans>Export as HTML</Trans>
      </a>
      <Button
        onPress={() => {
          window.print()
        }}
        className={action}
      >
        <Printer size={16} aria-hidden />
        <Trans>Print</Trans>
      </Button>
    </>
  )
