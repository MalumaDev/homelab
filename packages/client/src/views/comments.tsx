// The comments rail, as in the agreed prototype (FR-E-01 to FR-E-04, FR-E-16): a new comment on the selection
// or on the whole document, threads with their passage or marked as on the whole document, detached once the
// passage is gone, with the words they were made on; replies; reactions from the fixed set with who gave them;
// a comment deleted by its author or an administrator, a whole thread by its first author or one, each after
// its question; threads resolved and reopened, the resolved ones shown on request. Beside the text on a wide
// screen, a bottom sheet on a narrow one. A view.
import type { Comment, ReactionKind, Thread } from '@homelab/contract/comments'
import { Trans, useLingui } from '@lingui/react/macro'
import {
  CircleCheck,
  CircleHelp,
  FileText,
  Heart,
  type LucideIcon,
  PartyPopper,
  RotateCcw,
  ThumbsUp,
  Trash2,
  Unlink,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button, Form, TextArea, TextField, ToggleButton } from 'react-aria-components'
import { danger, iconButton, primary, quiet, secondary, textArea } from '../ui/styles.ts'
import { commentTime, initials, reactionKinds, threadElementId } from './comments-data.ts'

export interface CommentsRailProps {
  readonly threads: readonly Thread[]
  readonly me: { readonly id: string; readonly isAdmin: boolean }
  // The threads whose passage is gone from the text (FR-E-04): what the editor sees, never stored.
  readonly detached: ReadonlySet<string>
  readonly active?: string | undefined
  // The words of the selection a new comment is on; none, the new comment is on the whole document.
  readonly selection?: string | undefined
  readonly onClearSelection?: () => void
  readonly onStart: (text: string) => void
  readonly onReply: (threadId: string, text: string) => void
  readonly onReact: (commentId: string, kind: ReactionKind, given: boolean) => void
  readonly onDeleteComment: (commentId: string) => void
  readonly onDeleteThread: (threadId: string) => void
  readonly onResolve: (threadId: string, resolved: boolean) => void
  // The passage of a thread shown and selected in the text.
  readonly onGo: (threadId: string) => void
  readonly onClose: () => void
}

const reactionIcons: Readonly<Record<ReactionKind, LucideIcon>> = {
  like: ThumbsUp,
  heart: Heart,
  celebrate: PartyPopper,
  question: CircleHelp,
}

// A text field and its button: a new comment or a reply, emptied once sent.
const Compose = ({
  label,
  button,
  rows,
  onSend,
  takeFocus = false,
}: {
  readonly label: string
  readonly button: string
  readonly rows: number
  readonly onSend: (text: string) => void
  readonly takeFocus?: boolean
}) => {
  const [text, setText] = useState('')
  // A new comment on a selection: its field takes the focus.
  const field = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (takeFocus) field.current?.focus()
  }, [takeFocus])
  return (
    <Form
      className="grid gap-1.5"
      onSubmit={(event) => {
        event.preventDefault()
        if (text.trim() === '') return
        onSend(text.trim())
        setText('')
      }}
    >
      <TextField value={text} onChange={setText} aria-label={label} maxLength={4000}>
        <TextArea rows={rows} placeholder={label} className={textArea} ref={field} />
      </TextField>
      <div className="flex justify-end">
        <Button type="submit" className={primary} isDisabled={text.trim() === ''}>
          {button}
        </Button>
      </div>
    </Form>
  )
}

// Asked before anything is deleted: the question, then Cancel or Delete.
const Asking = ({
  question,
  onCancel,
  onDelete,
}: {
  readonly question: string
  readonly onCancel: () => void
  readonly onDelete: () => void
}) => (
  <div role="alert" className="grid gap-2 rounded-control border border-danger p-2 text-[13px]">
    <p className="m-0 font-semibold">{question}</p>
    <div className="flex flex-wrap gap-2">
      <Button onPress={onCancel} className={secondary}>
        <Trans>Cancel</Trans>
      </Button>
      <Button onPress={onDelete} className={danger}>
        <Trans>Delete</Trans>
      </Button>
    </div>
  </div>
)

const CommentBox = ({
  comment,
  me,
  onReact,
  onDelete,
}: {
  readonly comment: Comment
  readonly me: CommentsRailProps['me']
  readonly onReact: CommentsRailProps['onReact']
  readonly onDelete: () => void
}) => {
  const { t, i18n } = useLingui()
  const [asking, setAsking] = useState(false)
  const names: Readonly<Record<ReactionKind, string>> = {
    like: t`Like`,
    heart: t`Heart`,
    celebrate: t`Celebrate`,
    question: t`Question`,
  }
  const author = comment.author.name
  const mayDelete = comment.text !== null && (comment.author.id === me.id || me.isAdmin)
  return (
    <div className="grid gap-1 border-line not-first:border-t not-first:pt-2">
      <div className="flex items-center gap-2 text-[13px]">
        <span
          aria-hidden
          className="grid size-[22px] shrink-0 place-items-center rounded-full border border-control bg-sunken text-[10px] font-semibold"
        >
          {initials(author)}
        </span>
        <span className="font-semibold">{author}</span>
        <time dateTime={comment.createdAt} className="ms-auto text-[12px] text-muted">
          {commentTime(comment.createdAt, i18n.locale)}
        </time>
        {mayDelete ? (
          <Button
            aria-label={t`Delete the comment by ${author}`}
            onPress={() => {
              setAsking(true)
            }}
            className={iconButton}
          >
            <Trash2 size={14} aria-hidden />
          </Button>
        ) : null}
      </div>
      {comment.text === null ? (
        <p className="m-0 text-[14px] text-muted italic">
          <Trans>This comment was deleted.</Trans>
        </p>
      ) : (
        <p className="m-0 text-[14px] whitespace-pre-wrap">{comment.text}</p>
      )}
      {asking ? (
        <Asking
          question={t`Delete this comment? This cannot be undone.`}
          onCancel={() => {
            setAsking(false)
          }}
          onDelete={() => {
            setAsking(false)
            onDelete()
          }}
        />
      ) : null}
      {comment.text === null ? null : (
        <div className="flex flex-wrap gap-1">
          {reactionKinds.map((kind) => {
            const by = comment.reactions.find((reaction) => reaction.kind === kind)?.by ?? []
            const Icon = reactionIcons[kind]
            const name = names[kind]
            const count = by.length
            const who = by.map((person) => person.name).join(', ')
            return (
              <ToggleButton
                key={kind}
                isSelected={by.some((person) => person.id === me.id)}
                onChange={(given) => {
                  onReact(comment.id, kind, given)
                }}
                aria-label={count === 0 ? name : t`${name}, ${count}: ${who}`}
                className="inline-flex min-h-6 items-center gap-1 rounded-full border border-line bg-raised px-1.5 text-[12px] text-ink outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent aria-pressed:border-accent aria-pressed:bg-selection"
              >
                <Icon size={13} aria-hidden />
                {count === 0 ? null : <span aria-hidden>{count}</span>}
              </ToggleButton>
            )
          })}
        </div>
      )}
      {comment.text === null || comment.reactions.length === 0 ? null : (
        <p className="m-0 text-[12px] text-muted">
          {comment.reactions
            .map(
              (reaction) =>
                `${names[reaction.kind]}: ${reaction.by.map((person) => person.name).join(', ')}`,
            )
            .join(' · ')}
        </p>
      )}
    </div>
  )
}

const ThreadBox = ({
  thread,
  detached,
  active,
  me,
  onReply,
  onReact,
  onDeleteComment,
  onDeleteThread,
  onResolve,
  onGo,
}: Pick<
  CommentsRailProps,
  'me' | 'onReply' | 'onReact' | 'onDeleteComment' | 'onDeleteThread' | 'onResolve' | 'onGo'
> & {
  readonly thread: Thread
  readonly detached: boolean
  readonly active: boolean
}) => {
  const { t } = useLingui()
  const [asking, setAsking] = useState(false)
  const first = thread.comments[0]
  const firstAuthor = first?.author.name ?? ''
  const mayDelete = first !== undefined && (first.author.id === me.id || me.isAdmin)
  const resolver = thread.resolved?.by.name ?? ''
  return (
    <article
      id={threadElementId(thread.id)}
      tabIndex={-1}
      aria-label={t`Thread by ${firstAuthor}`}
      className={`grid gap-2 rounded-panel border bg-bg px-3 py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-accent ${active ? 'border-accent ring-1 ring-accent' : 'border-line'}`}
    >
      {thread.passage === null ? (
        <span className="inline-flex items-center gap-1 text-[12px] text-muted">
          <FileText size={13} aria-hidden />
          <Trans>On the whole document</Trans>
        </span>
      ) : (
        <>
          {detached ? (
            <blockquote className="m-0 border-s-2 border-control ps-2 text-[13px] text-muted italic">
              {thread.passage.quote}
            </blockquote>
          ) : (
            <Button
              onPress={() => {
                onGo(thread.id)
              }}
              aria-label={t`Show the passage: ${thread.passage.quote}`}
              className="m-0 cursor-pointer border-s-2 border-control ps-2 text-start text-[13px] text-muted italic outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-accent"
            >
              {thread.passage.quote}
            </Button>
          )}
          {detached ? (
            <span className="inline-flex items-center gap-1 text-[12px] text-muted">
              <Unlink size={13} aria-hidden />
              <Trans>The passage was removed; the comment stays on the document.</Trans>
            </span>
          ) : null}
        </>
      )}
      {thread.resolved === null ? null : (
        <span className="inline-flex items-center gap-1 text-[12px] text-muted">
          <CircleCheck size={13} aria-hidden className="text-success" />
          <Trans>Resolved by {resolver}</Trans>
        </span>
      )}
      {thread.comments.map((comment) => (
        <CommentBox
          key={comment.id}
          comment={comment}
          me={me}
          onReact={onReact}
          onDelete={() => {
            onDeleteComment(comment.id)
          }}
        />
      ))}
      {asking ? (
        <Asking
          question={t`Delete this thread and every reply in it? This cannot be undone.`}
          onCancel={() => {
            setAsking(false)
          }}
          onDelete={() => {
            setAsking(false)
            onDeleteThread(thread.id)
          }}
        />
      ) : null}
      {thread.resolved === null ? (
        <Compose
          label={t`Reply to ${firstAuthor}`}
          button={t`Reply`}
          rows={1}
          onSend={(text) => {
            onReply(thread.id, text)
          }}
        />
      ) : null}
      <div className="flex flex-wrap gap-1">
        <Button
          onPress={() => {
            onResolve(thread.id, thread.resolved === null)
          }}
          className={quiet}
        >
          {thread.resolved === null ? (
            <>
              <CircleCheck size={13} aria-hidden />
              <Trans>Resolve</Trans>
            </>
          ) : (
            <>
              <RotateCcw size={13} aria-hidden />
              <Trans>Reopen</Trans>
            </>
          )}
        </Button>
        {mayDelete ? (
          <Button
            onPress={() => {
              setAsking(true)
            }}
            className={quiet}
          >
            <Trash2 size={13} aria-hidden />
            <Trans>Delete the thread</Trans>
          </Button>
        ) : null}
      </div>
    </article>
  )
}

export const CommentsRail = ({
  threads,
  me,
  detached,
  active,
  selection,
  onClearSelection,
  onStart,
  onClose,
  ...actions
}: CommentsRailProps) => {
  const { t } = useLingui()
  const [showResolved, setShowResolved] = useState(false)
  const resolved = threads.filter((thread) => thread.resolved !== null).length
  const shown = threads.filter((thread) => showResolved || thread.resolved === null)
  return (
    <aside
      aria-labelledby="comments-title"
      className="fixed inset-x-0 bottom-0 z-25 flex max-h-[70vh] flex-col rounded-t-panel border-t border-line bg-raised shadow-dialog print:hidden lg:sticky lg:top-[30px] lg:inset-x-auto lg:bottom-auto lg:z-auto lg:max-h-[calc(100vh-160px)] lg:self-start lg:rounded-none lg:border-t-0 lg:border-s lg:shadow-none"
    >
      <div className="flex items-center justify-between border-b border-line px-3 py-2.5">
        <h2 id="comments-title" className="m-0 text-[14px] font-semibold">
          <Trans>Comments</Trans>
        </h2>
        <Button aria-label={t`Close panel`} onPress={onClose} className={iconButton}>
          <X size={16} aria-hidden />
        </Button>
      </div>
      <div className="grid content-start gap-2.5 overflow-y-auto p-2.5">
        {selection === undefined ? null : (
          <div className="grid gap-1">
            <span className="text-[12px] text-muted">
              <Trans>On the selection</Trans>
            </span>
            <div className="flex items-start gap-1">
              <blockquote className="m-0 flex-1 border-s-2 border-accent ps-2 text-[13px] text-muted italic">
                {selection}
              </blockquote>
              {onClearSelection === undefined ? null : (
                <Button
                  aria-label={t`Comment on the whole document instead`}
                  onPress={onClearSelection}
                  className={iconButton}
                >
                  <X size={14} aria-hidden />
                </Button>
              )}
            </div>
          </div>
        )}
        <Compose
          key={selection ?? ''}
          takeFocus={selection !== undefined}
          label={
            selection === undefined ? t`Comment on the whole document` : t`Comment on the selection`
          }
          button={t`Comment`}
          rows={2}
          onSend={onStart}
        />
        {threads.length === 0 ? (
          <p className="m-0 text-[13px] text-muted">
            <Trans>No comments yet.</Trans>
          </p>
        ) : null}
        {shown.map((thread) => (
          <ThreadBox
            key={thread.id}
            thread={thread}
            detached={detached.has(thread.id)}
            active={thread.id === active}
            me={me}
            {...actions}
          />
        ))}
        {resolved === 0 ? null : (
          <ToggleButton
            isSelected={showResolved}
            onChange={setShowResolved}
            className={`${quiet} justify-self-start`}
          >
            {showResolved ? (
              <Trans>Hide resolved threads</Trans>
            ) : (
              <Trans>Show resolved threads ({resolved})</Trans>
            )}
          </ToggleButton>
        )}
      </div>
    </aside>
  )
}
