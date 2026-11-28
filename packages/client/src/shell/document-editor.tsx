// A document's text, open in real time: the bar that says whether it is saved and who else is here, and the
// editor over it (FR-C-01 to FR-C-05, FR-C-12), where files are attached and an image made the cover (FR-C-10);
// in a git collection, a check for changes made outside, and the overlaps they left told and resolved beside the
// text (FR-C-06, decision-25 points 9 and 11); its comments beside it, their passages marked in the text
// (FR-E-01 to FR-E-04, FR-E-16), or its outline, the heading being read marked (FR-F-07); the find bar over it,
// replacing for an editor (FR-F-09). A container
// (frontend.md §2).
import type { Passage, ReactionKind } from '@homelab/contract/comments'
import type { Me } from '@homelab/contract/identity'
import { groupMention } from '@homelab/editor-schema/mention'
import { gitProfile, type Profile } from '@homelab/editor-schema/profiles'
import type { HocuspocusProvider } from '@hocuspocus/provider'
import { useLingui } from '@lingui/react/macro'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import type { Editor } from '@tiptap/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ApiError } from '../api/api.ts'
import { api } from '../api/client.ts'
import { DocBar } from '../views/editor/docbar.tsx'
import { sizeText } from '../views/address.ts'
import type { Uploading } from '../views/editor/attachments.ts'
import { DocumentEditor, type Person } from '../views/editor/editor.tsx'
import { LinkLabel, type LinkedDocuments } from '../views/editor/document-link.tsx'
import { documentHref } from '../views/sharing-data.ts'
import { resolveOverlap, type OverlapChoice } from '../views/editor/overlap.ts'
import { MergePanel, OverlapNotice } from '../views/overlaps.tsx'
import { CommentsRail } from '../views/comments.tsx'
import {
  followHeadings,
  headingTops,
  onScrolling,
  rails,
  readingAt,
  showHeading,
  type Heading,
  type Rail,
} from '../views/editor/outline.ts'
import { OutlineRail } from '../views/outline.tsx'
import { LinkedFromRail } from '../views/linked-from.tsx'
import { FindBar } from '../views/find-bar.tsx'
import {
  find,
  followFound,
  onFindKeys,
  replace,
  stopFinding,
  type Found,
} from '../views/editor/find.ts'
import { threadElementId } from '../views/comments-data.ts'
import {
  passageRange,
  selectedPassage,
  showPassages,
  type PassageEvents,
} from '../views/editor/passages.ts'
import { useLocal } from './capabilities.ts'
import { cursorColour, useCollab } from './collab.ts'

// Members and groups found by name for a mention (FR-C-01, FR-E-05), in the text and in a comment.
const findPeople = async (query: string): Promise<readonly Person[]> => {
  const found = await api.directory(query)
  return [
    ...found.members.map((member) => ({ id: member.id, label: member.name })),
    ...found.groups.map((name) => ({ id: groupMention(name), label: name })),
  ]
}

// No one else to mention alone in the desktop app (FR-G-23).
const noPeople = async (): Promise<readonly Person[]> => Promise.resolve([])

// Documents found by part of their title for a link by "@" (FR-F-13): only those the member may read.
const findDocuments = async (query: string): Promise<readonly Person[]> =>
  (await api.search({ title: query })).results.map((result) => ({
    id: result.id,
    label: result.title,
    document: true,
  }))

// A linked document's label from the query its own page reads, so a rename shows at once (AC-F-13-2); one the
// member may not read, or gone, is restricted.
const LinkedLabel = ({ id }: { readonly id: string }) => {
  const found = useQuery({
    queryKey: ['document', id],
    queryFn: async () => api.document(id),
    retry: false,
  })
  return (
    <LinkLabel
      shown={
        found.isError
          ? null
          : found.data === undefined
            ? undefined
            : { title: found.data.title, icon: found.data.icon }
      }
    />
  )
}

// A heading counts as being read once its top has passed this far down the window, in pixels: the rail's own top.
const readingLine = 40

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
  const people = useLocal() ? noPeople : findPeople
  const navigate = useNavigate()
  const linked = useMemo<LinkedDocuments>(
    () => ({
      Label: LinkedLabel,
      open: (id) => {
        void navigate({ to: documentHref(id) })
      },
    }),
    [navigate],
  )
  // The documents linking to this one (FR-F-14).
  const linkedFrom = useQuery({
    queryKey: ['links', documentId],
    queryFn: async () => api.linkedFrom(documentId),
  })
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
  // Told it may no longer be edited: the document read again, to say why, a lock maybe (FR-C-16).
  useEffect(() => {
    if (collab.status === 'no-longer-editable')
      void queryClient.invalidateQueries({ queryKey: ['document', documentId] })
  }, [collab.status, documentId, queryClient])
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
  // Also kept as state: the passages are given to each editor made.
  const [made, setMade] = useState<Editor>()
  const onEditor = useCallback((given: Editor) => {
    editor.current = given
    setMade(given)
  }, [])
  const [resolving, setResolving] = useState(false)

  // The comments (FR-E-01 to FR-E-04, FR-E-16), read again whenever the server says they changed.
  const threads = useQuery({
    queryKey: ['comments', documentId],
    queryFn: async () => api.threads(documentId),
  })
  useEffect(() => {
    if (collab.commentChanges > 0)
      void queryClient.invalidateQueries({ queryKey: ['comments', documentId] })
  }, [collab.commentChanges, documentId, queryClient])
  // The rail beside the text holds the comments or the outline, one at a time, as the prototype.
  const [rail, setRail] = useState<Rail>()
  const railOpen = rail !== undefined
  const [selection, setSelection] = useState<Passage>()
  const [active, setActive] = useState<string>()
  const [detached, setDetached] = useState<ReadonlySet<string>>(new Set())
  const all = useMemo(() => threads.data?.threads ?? [], [threads.data])
  const marked = useMemo(
    () =>
      all.flatMap((thread) =>
        thread.passage === null || thread.resolved !== null
          ? []
          : [
              {
                id: thread.id,
                passage: thread.passage,
                label: t`Comments on “${thread.passage.quote}”`,
              },
            ],
      ),
    [all, t],
  )
  // Its handlers only set state, so they stay the same and the editor is made once.
  const passages = useMemo<PassageEvents>(
    () => ({
      onGo: (threadId, byKeyboard) => {
        setRail(rails.comments)
        setActive(threadId)
        // A thread reached from the text by keyboard takes the focus once it is drawn.
        if (byKeyboard)
          requestAnimationFrame(() => {
            globalThis.document.getElementById(threadElementId(threadId))?.focus()
          })
      },
      onDetached: setDetached,
    }),
    [],
  )
  useEffect(() => {
    if (made !== undefined) showPassages(made, { threads: marked, active, synced: collab.synced })
  }, [made, marked, active, collab.synced])
  // The outline's headings as typed, and the one being read while the outline is open (AC-F-07-2).
  const [headings, setHeadings] = useState<readonly Heading[]>([])
  const [reading, setReading] = useState<number>()
  useEffect(() => (made === undefined ? undefined : followHeadings(made, setHeadings)), [made])
  useEffect(
    () =>
      made === undefined || rail !== rails.outline
        ? undefined
        : onScrolling(() => {
            setReading(readingAt(headingTops(made, headings), readingLine))
          }),
    [made, rail, headings],
  )
  // The find bar (FR-F-09): opened by Ctrl+F or the bar's button, opened again to take the focus back.
  const [finding, setFinding] = useState(0)
  const [query, setQuery] = useState('')
  const [found, setFound] = useState<Found>()
  useEffect(() => (made === undefined ? undefined : followFound(made, setFound)), [made])
  useEffect(
    () =>
      onFindKeys(() => {
        setFinding((times) => times + 1)
      }),
    [],
  )
  const go = (step: number) => {
    const { at = 0, matches = [] } = found ?? {}
    if (made !== undefined && matches.length > 0)
      find(made, query, (at + step + matches.length) % matches.length)
  }
  const closeFind = () => {
    setFinding(0)
    if (made === undefined) return
    stopFinding(made)
    made.commands.focus()
  }
  const changed = async () => queryClient.invalidateQueries({ queryKey: ['comments', documentId] })
  const commenting = useMutation({
    mutationFn: async (run: () => Promise<unknown>) => run(),
    onSuccess: changed,
    onError: () => {
      setFailed(t`The comments could not be changed. Try again.`)
    },
  })
  const run = (call: () => Promise<unknown>) => {
    setFailed(undefined)
    commenting.mutate(call)
  }
  const onComment = useCallback(() => {
    if (editor.current === undefined) return
    setSelection(selectedPassage(editor.current))
    setRail(rails.comments)
  }, [])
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
        comments={{
          count: all.filter((thread) => thread.resolved === null).length,
          open: rail === rails.comments,
          onToggle: (shown) => {
            setRail(shown ? rails.comments : undefined)
          },
        }}
        find={{
          open: finding > 0,
          onToggle: (shown) => {
            if (shown) setFinding(1)
            else closeFind()
          },
        }}
        linked={{
          count: linkedFrom.data?.documents.length ?? 0,
          open: rail === rails.linked,
          onToggle: (shown) => {
            setRail(shown ? rails.linked : undefined)
          },
        }}
        outline={{
          open: rail === rails.outline,
          onToggle: (shown) => {
            setRail(shown ? rails.outline : undefined)
          },
        }}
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
      {finding === 0 ? null : (
        <FindBar
          key={finding}
          query={query}
          count={found?.matches.length ?? 0}
          at={found?.at ?? 0}
          onQuery={(asked) => {
            setQuery(asked)
            if (made !== undefined) find(made, asked, 0)
          }}
          onNext={() => {
            go(1)
          }}
          onPrevious={() => {
            go(-1)
          }}
          onClose={closeFind}
          onReplace={
            collab.readOnly
              ? undefined
              : (text, every) => {
                  if (made !== undefined) replace(made, text, every)
                }
          }
        />
      )}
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
            : railOpen
              ? 'grid gap-4 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start'
              : undefined
        }
      >
        <DocumentEditor
          document={collab.document}
          readOnly={collab.readOnly}
          findPeople={people}
          findDocuments={findDocuments}
          linked={linked}
          uploading={uploading}
          profile={profile}
          onEditor={onEditor}
          passages={passages}
          onComment={onComment}
          {...(onCover === undefined ? {} : { onCover })}
          {...(collaboration === undefined ? {} : { collaboration })}
        />
        {rail !== rails.outline || (resolving && open !== undefined) ? null : (
          <OutlineRail
            headings={headings}
            reading={reading}
            onGo={(at) => {
              if (made !== undefined) showHeading(made, at)
            }}
            onClose={() => {
              setRail(undefined)
            }}
          />
        )}
        {rail !== rails.linked || (resolving && open !== undefined) ? null : (
          <LinkedFromRail
            documents={linkedFrom.data?.documents ?? []}
            onClose={() => {
              setRail(undefined)
            }}
          />
        )}
        {rail !== rails.comments || (resolving && open !== undefined) ? null : (
          <CommentsRail
            threads={all}
            me={me}
            detached={detached}
            active={active}
            selection={selection?.quote}
            onClearSelection={() => {
              setSelection(undefined)
            }}
            onStart={(text) => {
              const on = selection
              setSelection(undefined)
              run(async () => api.startThread(documentId, text, on))
            }}
            onReply={(threadId, text) => {
              run(async () => api.reply(threadId, text))
            }}
            onReact={(commentId, kind: ReactionKind, given) => {
              run(async () => api.react(commentId, kind, given))
            }}
            onDeleteComment={(commentId) => {
              run(async () => api.deleteComment(commentId))
            }}
            onDeleteThread={(threadId) => {
              run(async () => api.deleteThread(threadId))
            }}
            onResolve={(threadId, resolved) => {
              run(async () => api.resolveThread(threadId, resolved))
            }}
            onGo={(threadId) => {
              const passage = all.find((thread) => thread.id === threadId)?.passage
              const range =
                passage === null || passage === undefined || editor.current === undefined
                  ? undefined
                  : passageRange(editor.current, passage)
              setActive(threadId)
              if (range !== undefined)
                editor.current?.chain().focus().setTextSelection(range).scrollIntoView().run()
            }}
            onClose={() => {
              setRail(undefined)
            }}
            findPeople={people}
          />
        )}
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
