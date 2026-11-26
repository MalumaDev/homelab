// The comments rail as the prototype shows it (FR-E-01 to FR-E-04, FR-E-16): empty, threads on a passage and on
// the whole document, a reply, reactions with who gave them, a detached passage with its words, a comment and a
// whole thread deleted after their question, a deleted comment whose replies stay, resolved threads shown on
// request, and a reader, who comments like anyone who reads; each story is also a test, with axe (decision-18).
import type { ReactionKind, Thread } from '@homelab/contract/comments'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, within } from 'storybook/test'
import { CommentsRail } from './comments.tsx'
import { PeopleProvider, type ShowPerson } from './person-card.tsx'

const ada = { id: 'm-ada', name: 'Ada Example' }
const grace = { id: 'm-grace', name: 'Grace Example' }
const at = '2026-10-15T09:00:00.000Z'

const question = {
  id: 'c1',
  author: grace,
  agent: null,
  text: 'Which version number do we use?',
  createdAt: at,
  reactions: [{ kind: 'like', by: [ada, grace] }],
} as const
const answer = {
  id: 'c2',
  author: ada,
  agent: null,
  text: 'The next minor one.',
  createdAt: at,
  reactions: [],
}
const onPassage: Thread = {
  id: 't1',
  passage: { start: 'AAA=', end: 'AAA=', quote: 'Tag the release' },
  resolved: null,
  comments: [question, answer],
}
const onDocument: Thread = {
  id: 't2',
  passage: null,
  resolved: null,
  comments: [
    {
      id: 'c3',
      author: ada,
      agent: null,
      text: 'This list is up to date.',
      createdAt: at,
      reactions: [],
    },
  ],
}
const byAgent: Thread = {
  id: 't4',
  passage: null,
  resolved: null,
  comments: [
    {
      id: 'c5',
      author: grace,
      agent: 'Review agent',
      text: 'Two links are broken.',
      createdAt: at,
      reactions: [],
    },
  ],
}
const resolved: Thread = {
  id: 't3',
  passage: null,
  resolved: { by: grace, at },
  comments: [
    {
      id: 'c4',
      author: grace,
      agent: null,
      text: 'Add the rollback.',
      createdAt: at,
      reactions: [],
    },
  ],
}

const meta = {
  component: CommentsRail,
  args: {
    threads: [onPassage, onDocument],
    me: { id: ada.id, isAdmin: false },
    detached: new Set<string>(),
    onStart: fn<(text: string) => void>(),
    onReply: fn<(threadId: string, text: string) => void>(),
    onReact: fn<(commentId: string, kind: ReactionKind, given: boolean) => void>(),
    onDeleteComment: fn<(commentId: string) => void>(),
    onDeleteThread: fn<(threadId: string) => void>(),
    onResolve: fn<(threadId: string, resolved: boolean) => void>(),
    onGo: fn<(threadId: string) => void>(),
    onClose: fn<() => void>(),
    findPeople: fn(async (query: string) =>
      Promise.resolve(
        [
          { id: 'm-grace', label: 'Grace Example' },
          { id: 'group:Platform team', label: 'Platform team' },
        ].filter((each) => each.label.toLowerCase().includes(query.toLowerCase())),
      ),
    ),
  },
} satisfies Meta<typeof CommentsRail>
export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {
  args: { threads: [] },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByText('No comments yet.')).toBeVisible()
    await userEvent.type(
      canvas.getByRole('textbox', { name: 'Comment on the whole document' }),
      'Looks good.',
    )
    await userEvent.click(canvas.getByRole('button', { name: 'Comment' }))
    await expect(args.onStart).toHaveBeenCalledWith('Looks good.')
  },
}

export const Threads: Story = {
  name: 'AC-E-01-1 threads on a passage and on the whole document, the passage shown in the text',
  play: async ({ canvas, args }) => {
    const passage = within(canvas.getByRole('article', { name: 'Thread by Grace Example' }))
    await userEvent.click(
      passage.getByRole('button', { name: 'Show the passage: Tag the release' }),
    )
    await expect(args.onGo).toHaveBeenCalledWith('t1')
    const whole = within(canvas.getByRole('article', { name: 'Thread by Ada Example' }))
    await expect(whole.getByText('On the whole document')).toBeVisible()
  },
}

export const OnTheSelection: Story = {
  name: 'AC-E-01-1 a new comment on the selection, its words shown',
  args: { selection: 'health check for ten minutes', onClearSelection: fn<() => void>() },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByText('health check for ten minutes')).toBeVisible()
    const field = canvas.getByRole('textbox', { name: 'Comment on the selection' })
    await expect(field).toHaveFocus()
    await userEvent.type(field, 'Ten is too short.')
    await userEvent.click(canvas.getByRole('button', { name: 'Comment' }))
    await expect(args.onStart).toHaveBeenCalledWith('Ten is too short.')
  },
}

export const Mentions: Story = {
  name: 'AC-E-05-1 "@" in a comment offers members and groups; those chosen are kept as mentions',
  args: { threads: [] },
  play: async ({ canvas, args }) => {
    const field = canvas.getByRole('textbox', { name: 'Comment on the whole document' })
    await userEvent.type(field, 'Ask @pla')
    const list = await screen.findByRole('listbox', { name: 'People and groups' })
    await expect(within(list).getByRole('option', { name: 'Platform team group' })).toBeVisible()
    await userEvent.keyboard('{Enter}')
    await expect(field).toHaveValue('Ask @Platform team ')
    await userEvent.type(field, 'and @gr')
    await userEvent.click(await screen.findByRole('option', { name: 'Grace Example' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Comment' }))
    await expect(args.onStart).toHaveBeenCalledWith(
      'Ask [@Platform team](mention:group%3APlatform%20team) and [@Grace Example](mention:m-grace)',
    )
  },
}

export const MentionShown: Story = {
  name: 'AC-E-05-1 a kept comment shows its mentions by name',
  args: {
    threads: [
      {
        ...onDocument,
        comments: [
          {
            ...onDocument.comments[0],
            id: 'c9',
            agent: null,
            author: grace,
            text: 'Ask [@Platform team](mention:group%3APlatform%20team) 🚀',
            createdAt: at,
            reactions: [],
          },
        ],
      },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('@Platform team')).toBeVisible()
    await expect(canvas.queryByText(/mention:/)).toBeNull()
    await expect(canvas.getByRole('img', { name: '🚀' })).toBeVisible()
  },
}

const showAgent = fn<ShowPerson>()

export const ByAnAgent: Story = {
  name: 'AC-G-09-1 a comment by an agent names it and the member it acts for, and opens its card',
  args: { threads: [byAgent] },
  render: (args) => (
    <PeopleProvider value={showAgent}>
      <CommentsRail {...args} />
    </PeopleProvider>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('for Grace Example')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Review agent' }))
    await expect(showAgent).toHaveBeenLastCalledWith('m-grace', expect.anything(), 'Review agent')
  },
}

export const Reply: Story = {
  name: 'AC-E-02-1 a reply to a thread, by keyboard',
  play: async ({ canvas, args }) => {
    const thread = within(canvas.getByRole('article', { name: 'Thread by Ada Example' }))
    await userEvent.type(thread.getByRole('textbox', { name: 'Reply to Ada Example' }), 'Thanks.')
    await userEvent.click(thread.getByRole('button', { name: 'Reply' }))
    await expect(args.onReply).toHaveBeenCalledWith('t2', 'Thanks.')
  },
}

export const Reactions: Story = {
  name: 'AC-E-02-1 reactions from the fixed set, with who gave them; one taken back',
  play: async ({ canvas, args }) => {
    const like = canvas.getByRole('button', { name: 'Like, 2: Ada Example, Grace Example' })
    await expect(like).toHaveAttribute('aria-pressed', 'true')
    await expect(canvas.getByRole('img', { name: '👍' })).toBeVisible()
    await expect(canvas.getByText('Ada Example, Grace Example')).toBeVisible()
    await userEvent.click(like)
    await expect(args.onReact).toHaveBeenCalledWith('c1', 'like', false)
    await userEvent.click(canvas.getAllByRole('button', { name: 'Heart' })[0] ?? like)
    await expect(args.onReact).toHaveBeenCalledWith('c1', 'heart', true)
  },
}

export const Detached: Story = {
  name: 'AC-E-04-1 the passage deleted, the comment stays on the document with its words, marked detached',
  args: { detached: new Set(['t1']) },
  play: async ({ canvas }) => {
    const thread = within(canvas.getByRole('article', { name: 'Thread by Grace Example' }))
    await expect(
      thread.getByText('The passage was removed; the comment stays on the document.'),
    ).toBeVisible()
    await expect(thread.getByText('Tag the release')).toBeVisible()
    await expect(thread.queryByRole('button', { name: /Show the passage/ })).toBeNull()
  },
}

export const DeleteAsked: Story = {
  name: 'AC-E-03-1 its author deletes a comment, after its question',
  play: async ({ canvas, args }) => {
    const thread = within(canvas.getByRole('article', { name: 'Thread by Grace Example' }))
    await userEvent.click(thread.getByRole('button', { name: 'Delete the comment by Ada Example' }))
    const asked = within(canvas.getByRole('alert'))
    await expect(asked.getByText('Delete this comment? This cannot be undone.')).toBeVisible()
    await userEvent.click(asked.getByRole('button', { name: 'Delete' }))
    await expect(args.onDeleteComment).toHaveBeenCalledWith('c2')
  },
}

export const DeletedWithReplies: Story = {
  name: 'AC-E-03-2 a first comment deleted, its replies kept',
  args: {
    threads: [
      {
        ...onPassage,
        comments: [{ ...question, text: null, reactions: [] }, answer],
      },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('This comment was deleted.')).toBeVisible()
    await expect(canvas.getByText('The next minor one.')).toBeVisible()
  },
}

export const ThreadDeleted: Story = {
  name: 'AC-E-03-3 its first author deletes a whole thread, after its question',
  play: async ({ canvas, args }) => {
    const thread = within(canvas.getByRole('article', { name: 'Thread by Ada Example' }))
    await userEvent.click(thread.getByRole('button', { name: 'Delete the thread' }))
    await expect(
      thread.getByText('Delete this thread and every reply in it? This cannot be undone.'),
    ).toBeVisible()
    await userEvent.click(thread.getByRole('button', { name: 'Delete' }))
    await expect(args.onDeleteThread).toHaveBeenCalledWith('t2')
    const other = within(canvas.getByRole('article', { name: 'Thread by Grace Example' }))
    await expect(other.queryByRole('button', { name: 'Delete the thread' })).toBeNull()
  },
}

export const Resolved: Story = {
  name: 'AC-E-16-1 a thread resolved, hidden until asked for, then reopened',
  args: { threads: [onDocument, resolved] },
  play: async ({ canvas, args }) => {
    await expect(canvas.queryByText('Add the rollback.')).toBeNull()
    await userEvent.click(canvas.getByRole('button', { name: 'Show resolved threads (1)' }))
    await expect(canvas.getByText('Resolved by Grace Example')).toBeVisible()
    const thread = within(canvas.getByRole('article', { name: 'Thread by Grace Example' }))
    await userEvent.click(thread.getByRole('button', { name: 'Reopen' }))
    await expect(args.onResolve).toHaveBeenCalledWith('t3', false)
    await userEvent.click(
      within(canvas.getByRole('article', { name: 'Thread by Ada Example' })).getByRole('button', {
        name: 'Resolve',
      }),
    )
    await expect(args.onResolve).toHaveBeenCalledWith('t2', true)
  },
}

export const Reader: Story = {
  name: 'AC-E-01-1 a reader comments and replies, and deletes only what they wrote',
  args: { me: { id: 'm-reader', isAdmin: false } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('textbox', { name: 'Comment on the whole document' }),
    ).toBeVisible()
    await expect(canvas.getByRole('textbox', { name: 'Reply to Grace Example' })).toBeVisible()
    await expect(canvas.queryByRole('button', { name: /Delete/ })).toBeNull()
  },
}

export const Administrator: Story = {
  name: 'AC-E-03-1 an administrator deletes any comment and any thread',
  args: { me: { id: 'm-admin', isAdmin: true } },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('button', { name: /^Delete the comment by/ })).toHaveLength(3)
    await expect(canvas.getAllByRole('button', { name: 'Delete the thread' })).toHaveLength(2)
  },
}
