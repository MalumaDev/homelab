// A document's text, open in real time: the bar that says whether it is saved and who else is here, and the
// editor over it (FR-C-01 to FR-C-05, FR-C-12), where files are attached and an image made the cover (FR-C-10);
// in a git collection, a check for changes made outside, and the overlaps they left told and resolved beside the
// text (FR-C-06, decision-25 points 9 and 11). A container (frontend.md §2).
import type { Me } from '@homelab/contract/identity'
import { gitProfile, type Profile } from '@homelab/editor-schema/profiles'
import type { HocuspocusProvider } from '@hocuspocus/provider'
import { useLingui } from '@lingui/react/macro'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Editor } from '@tiptap/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ApiError } from '../api/api.ts'
import { api } from '../api/client.ts'
import { DocBar } from '../views/editor/docbar.tsx'
import { sizeText } from '../views/address.ts'
import type { Uploading } from '../views/editor/attachments.ts'
import { DocumentEditor, type Person } from '../views/editor/editor.tsx'
import { resolveOverlap, type OverlapChoice } from '../views/editor/overlap.ts'
import { MergePanel, OverlapNotice } from '../views/overlaps.tsx'
import { cursorColour, useCollab } from './collab.ts'

// Members found by name for a mention (FR-C-01); groups are not mentioned.
const findPeople = async (query: string): Promise<readonly Person[]> =>
  (await api.directory(query)).members.map((member) => ({ id: member.id, label: member.name }))

// Once what was typed has reached the server, or after two seconds.
const sent = async (provider: HocuspocusProvider | undefined): Promise<void> => {
  if (provider === undefined) return
  const until = Date.now() + 2000
  while (provider.unsyncedChanges > 0 && Date.now() < until)
    await new Promise((resolve) => {
      setTimeout(resolve, 50)
    })
}

export const DocumentEditorContainer = ({
  documentId,
  collectionId,
  me,
  onCover,
  profile,
}: {
  readonly documentId: string
  readonly collectionId: string
  readonly me: Me
  // A git collection's documents offer what markdown writes (FR-C-01).
  readonly profile: Profile
  readonly onCover?: (attachmentId: string) => void
}) => {
  const { t } = useLingui()
  // Kept the same between renders: the editor is made again whenever its extensions change, and these are
  // among their inputs.
  const user = useMemo(() => ({ name: me.name, color: cursorColour(me.id) }), [me.name, me.id])
  const collab = useCollab(documentId, user)
  const collaboration = useMemo(
    () => (collab.provider === undefined ? undefined : { provider: collab.provider, user }),
    [collab.provider, user],
  )
  const [failed, setFailed] = useState<string>()
  const queryClient = useQueryClient()
  const git = profile === gitProfile
  const overlaps = useQuery({
    queryKey: ['overlaps', documentId],
    queryFn: async () => api.overlaps(documentId),
    enabled: git,
  })
  // Told a change from outside was merged in: its overlaps read again.
  useEffect(() => {
    if (collab.outsideChanges > 0)
      void queryClient.invalidateQueries({ queryKey: ['overlaps', documentId] })
  }, [collab.outsideChanges, documentId, queryClient])
  const check = useMutation({
    mutationFn: async () => api.checkCollection(collectionId),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ['overlaps', documentId] }),
  })
  const editor = useRef<Editor>(undefined)
  const onEditor = useCallback((made: Editor) => {
    editor.current = made
  }, [])
  const [resolving, setResolving] = useState(false)
  const open = overlaps.data?.overlaps[0]
  const choose = async (choice: OverlapChoice) => {
    if (open === undefined || editor.current === undefined) return
    if (!resolveOverlap(editor.current, open.ours, open.theirs, choice))
      setFailed(t`The two versions were changed since: what is in the text stands.`)
    await sent(collab.provider)
    await api.resolveOverlap(open.id)
    await queryClient.invalidateQueries({ queryKey: ['overlaps', documentId] })
    setResolving(false)
  }
  const uploading = useMemo<Uploading>(
    () => ({
      upload: async (file, onProgress) => {
        setFailed(undefined)
        return api.uploadAttachment(documentId, file, onProgress)
      },
      progressText: (name, percent) => t`Uploading ${name}: ${percent}%`,
      onFailed: (file, error) => {
        const name = file.name
        const limit =
          error instanceof ApiError && error.code === 'attachment_too_large'
            ? error.violations[0]?.limit
            : undefined
        const most = limit === undefined ? '' : sizeText(limit)
        setFailed(
          limit === undefined
            ? t`${name} could not be attached.`
            : t`${name} is larger than ${most}, the most a file may be.`,
        )
      },
    }),
    [documentId, t],
  )
  return (
    <>
      <DocBar
        status={collab.status}
        others={collab.others}
        {...(git
          ? {
              check: {
                onCheck: () => {
                  check.mutate()
                },
                checking: check.isPending,
              },
            }
          : {})}
      />
      {open === undefined || collab.readOnly || resolving ? null : (
        <OverlapNotice
          count={overlaps.data?.overlaps.length ?? 0}
          onResolve={() => {
            setResolving(true)
          }}
        />
      )}
      {failed === undefined ? null : (
        <div role="alert" className="print:hidden">
          {failed}
        </div>
      )}
      <div
        className={
          resolving && open !== undefined
            ? 'grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start'
            : undefined
        }
      >
        <DocumentEditor
          document={collab.document}
          readOnly={collab.readOnly}
          findPeople={findPeople}
          uploading={uploading}
          profile={profile}
          onEditor={onEditor}
          {...(onCover === undefined ? {} : { onCover })}
          {...(collaboration === undefined ? {} : { collaboration })}
        />
        {!resolving || open === undefined ? null : (
          <MergePanel
            overlap={open}
            onChoose={(choice) => {
              void choose(choice)
            }}
            onClose={() => {
              setResolving(false)
            }}
          />
        )}
      </div>
    </>
  )
}
