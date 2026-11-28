// The access screens' containers: they search the directory, read what is there and save what the
// member changes (frontend.md §2; FR-A-07, FR-A-08, FR-A-19).
import type { Collection, DocumentView, RoleViews } from '@homelab/contract/content'
import { Trans, useLingui } from '@lingui/react/macro'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Lock, LogOut, UserPlus, Users } from 'lucide-react'
import { useState } from 'react'
import { Button } from 'react-aria-components'
import { api } from '../api/client.ts'
import { useLocal } from './capabilities.ts'
import { ErrorNotice, Loading } from '../ui/feedback.tsx'
import {
  AccessDialog,
  DocumentPermissionsPanel,
  InvitationsPanel,
  RolesPanel,
} from '../views/access/access-dialogs.tsx'
import type { Entry } from '../views/access/access-editor.tsx'
import { action, danger } from '../ui/styles.ts'
import { fold, invitedOf, peopleFound, personKey, type Person } from '../views/access/people.ts'

// Members and groups whose name holds what was typed; every member too, where it may be named.
export const useDirectory = (withEveryone: boolean) => {
  const { t } = useLingui()
  const [query, setQuery] = useState('')
  const typed = query.trim()
  const found = useQuery({
    queryKey: ['directory', typed],
    queryFn: async () => api.directory(typed),
    enabled: typed.length > 0,
  })
  return {
    query,
    onQueryChange: setQuery,
    found:
      typed.length === 0
        ? []
        : peopleFound(found.data, {
            typed,
            withEveryone,
            everyoneMatches: fold(t`Every member`).includes(fold(typed)),
          }),
  }
}

const personOf = (subject: RoleViews['roles'][number]['subject']): Person => subject

export const CollectionRolesDialog = ({
  collection,
  isOpen,
  onClose,
}: {
  readonly collection: Collection
  readonly isOpen: boolean
  readonly onClose: () => void
}) => {
  const { t } = useLingui()
  const queryClient = useQueryClient()
  const search = useDirectory(true)
  const roles = useQuery({
    queryKey: ['roles', collection.id],
    queryFn: async () => api.roles(collection.id),
    enabled: isOpen,
  })
  const save = useMutation({
    mutationFn: async (chosen: Parameters<typeof api.setRoles>[1]) =>
      api.setRoles(collection.id, chosen),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['roles', collection.id] })
      await queryClient.invalidateQueries({ queryKey: ['collections'] })
      onClose()
    },
  })
  const name = collection.name
  return (
    <AccessDialog heading={t`People in ${name}`} isOpen={isOpen} onClose={onClose}>
      {roles.data === undefined ? (
        <Loading />
      ) : (
        <RolesPanel
          entries={roles.data.roles.map(({ right, subject }) => ({
            person: personOf(subject),
            level: right,
          }))}
          canChange={collection.role === 'admin'}
          search={search}
          onClose={onClose}
          onSave={(chosen) => {
            save.mutate(chosen)
          }}
          isSaving={save.isPending}
          {...(save.isError ? { error: save.error } : {})}
        />
      )}
    </AccessDialog>
  )
}

export const DocumentPermissionsDialog = ({
  documentId,
  title,
  canChange,
  isOpen,
  onClose,
}: {
  readonly documentId: string
  readonly title: string
  readonly canChange: boolean
  readonly isOpen: boolean
  readonly onClose: () => void
}) => {
  const { t } = useLingui()
  const queryClient = useQueryClient()
  const search = useDirectory(true)
  const permissions = useQuery({
    queryKey: ['permissions', documentId],
    queryFn: async () => api.permissions(documentId),
    enabled: isOpen,
  })
  const save = useMutation({
    mutationFn: async (chosen: Parameters<typeof api.setPermissions>[1]) =>
      api.setPermissions(documentId, chosen),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['permissions', documentId] })
      onClose()
    },
  })
  return (
    <AccessDialog heading={t`Who can read and edit ${title}`} isOpen={isOpen} onClose={onClose}>
      {permissions.data === undefined ? (
        <Loading />
      ) : (
        <DocumentPermissionsPanel
          read={permissions.data.read?.map(personOf) ?? null}
          edit={permissions.data.edit?.map(personOf) ?? null}
          canChange={canChange}
          search={search}
          onClose={onClose}
          onSave={(chosen) => {
            save.mutate(chosen)
          }}
          isSaving={save.isPending}
          {...(save.isError ? { error: save.error } : {})}
        />
      )}
    </AccessDialog>
  )
}

export const CollectionInvitationsDialog = ({
  collection,
  isOpen,
  onClose,
}: {
  readonly collection: Collection
  readonly isOpen: boolean
  readonly onClose: () => void
}) => {
  const { t } = useLingui()
  const queryClient = useQueryClient()
  const search = useDirectory(false)
  const invitations = useQuery({
    queryKey: ['invitations', collection.id],
    queryFn: async () => api.collectionInvitations(collection.id),
    enabled: isOpen,
  })
  const refresh = async () =>
    queryClient.invalidateQueries({ queryKey: ['invitations', collection.id] })
  const invite = useMutation({
    mutationFn: async ({
      person,
      level,
    }: {
      readonly person: Person
      readonly level: 'read' | 'edit'
    }) => {
      const subject = invitedOf(person)
      return subject === undefined
        ? undefined
        : api.invite(collection.id, { right: level, subject })
    },
    onSuccess: refresh,
  })
  const withdraw = useMutation({
    mutationFn: async (invitationId: string) => api.withdrawInvitation(invitationId),
    onSuccess: refresh,
  })
  const list = invitations.data?.invitations ?? []
  const entries: Entry<'read' | 'edit'>[] = list.map((invitation) => ({
    person: personOf(invitation.subject),
    level: invitation.right,
    note:
      invitation.subject.kind === 'group'
        ? t`In at once`
        : invitation.accepted
          ? t`Accepted`
          : t`Waiting for an answer`,
  }))
  const name = collection.name
  const failed = invite.isError ? invite.error : withdraw.isError ? withdraw.error : undefined
  return (
    <AccessDialog heading={t`Invite to ${name}`} isOpen={isOpen} onClose={onClose}>
      {invitations.data === undefined ? (
        <Loading />
      ) : (
        <InvitationsPanel
          entries={entries}
          canChange={collection.role === 'owner'}
          search={search}
          onInvite={(person, level) => {
            invite.mutate({ person, level })
          }}
          onWithdraw={(person) => {
            const found = list.find(
              (each) => personKey(personOf(each.subject)) === personKey(person),
            )
            if (found !== undefined) withdraw.mutate(found.id)
          }}
          onClose={onClose}
          {...(failed === undefined ? {} : { error: failed })}
        />
      )}
    </AccessDialog>
  )
}

// What the member may do about access to a collection, and nothing else (FR-A-13): its people for a
// shared one; inviting for a personal one's owner; leaving for whoever was given it.
export const CollectionAccess = ({ collection }: { readonly collection: Collection }) => {
  const { t } = useLingui()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [people, setPeople] = useState(false)
  const [inviting, setInviting] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const close = () => {
    setPeople(false)
    setInviting(false)
    setLeaving(false)
  }
  const leave = useMutation({
    mutationFn: async () => api.leave(collection.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['collections'] })
      await navigate({ to: '/' })
    },
  })
  const name = collection.name
  // Alone in the desktop app there is no one to give a role, invite or leave to (FR-G-23).
  if (useLocal()) return null
  return (
    <div className="flex flex-wrap gap-2">
      {collection.kind === 'shared' ? (
        <Button
          onPress={() => {
            setPeople(true)
          }}
          className={action}
        >
          <Users size={16} aria-hidden />
          <Trans>People</Trans>
        </Button>
      ) : collection.role === 'owner' ? (
        <Button
          onPress={() => {
            setInviting(true)
          }}
          className={action}
        >
          <UserPlus size={16} aria-hidden />
          <Trans>Invite</Trans>
        </Button>
      ) : (
        <Button
          onPress={() => {
            setLeaving(true)
          }}
          className={action}
        >
          <LogOut size={16} aria-hidden />
          <Trans>Leave this collection</Trans>
        </Button>
      )}
      {collection.kind === 'shared' ? (
        <CollectionRolesDialog collection={collection} isOpen={people} onClose={close} />
      ) : null}
      {collection.role === 'owner' ? (
        <CollectionInvitationsDialog collection={collection} isOpen={inviting} onClose={close} />
      ) : null}
      <AccessDialog heading={t`Leave ${name}?`} isOpen={leaving} onClose={close}>
        <p className="text-[14px]">
          <Trans>You will no longer see it. Its owner can invite you again.</Trans>
        </p>
        {leave.isError ? <ErrorNotice error={leave.error} /> : null}
        <div className="flex justify-end gap-2">
          <Button onPress={close} className={action}>
            <Trans>Cancel</Trans>
          </Button>
          <Button
            onPress={() => {
              leave.mutate()
            }}
            className={danger}
          >
            <Trans>Leave</Trans>
          </Button>
        </div>
      </AccessDialog>
    </div>
  )
}

// A document's permissions, offered only to who may edit it (FR-A-12, AC-A-13-1).
export const DocumentAccess = ({ document }: { readonly document: DocumentView }) => {
  const [open, setOpen] = useState(false)
  const local = useLocal()
  if (!document.editable || local) return null
  return (
    <>
      <Button
        onPress={() => {
          setOpen(true)
        }}
        className={action}
      >
        <Lock size={16} aria-hidden />
        <Trans>Permissions</Trans>
      </Button>
      <DocumentPermissionsDialog
        documentId={document.id}
        title={document.title}
        canChange
        isOpen={open}
        onClose={() => {
          setOpen(false)
        }}
      />
    </>
  )
}
