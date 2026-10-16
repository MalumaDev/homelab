// Comments' passages in the editor (FR-E-01, FR-E-04): a reader's only button on a selection, a passage marked
// in the text and reached from it by pointer and by keyboard, and detached once its words are deleted; each
// story is also a test, with axe (decision-18). A local Yjs document stands in for the server's.
import { toYDoc } from '@homelab/editor-schema/state'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { Editor } from '@tiptap/react'
import { useMemo, useState } from 'react'
import { expect, fn, userEvent, waitFor } from 'storybook/test'
import { DocumentEditor } from './editor.tsx'
import { selectedPassage, showPassages, type PassageEvents } from './passages.ts'

const text = {
  type: 'doc',
  content: [
    { type: 'paragraph', content: [{ type: 'text', text: 'Tag the release with the version.' }] },
  ],
}

const made: { editor?: Editor } = {}
const onGo = fn<PassageEvents['onGo']>()
const onDetached = fn<PassageEvents['onDetached']>()

const Commented = (props: Parameters<typeof DocumentEditor>[0]) => {
  const [state] = useState(() => toYDoc(text, 'full'))
  const passages = useMemo<PassageEvents>(() => ({ onGo, onDetached }), [])
  return (
    <DocumentEditor
      {...props}
      document={state}
      passages={passages}
      onEditor={(editor) => {
        made.editor = editor
      }}
    />
  )
}

// The words from `from` to `to` made a thread's passage, as the rail's container does once the document is synced.
const markPassage = (editor: Editor, from: number, to: number) => {
  editor.commands.setTextSelection({ from, to })
  const passage = selectedPassage(editor)
  if (passage === undefined) throw new Error('no passage')
  showPassages(editor, {
    threads: [{ id: 't1', passage, label: 'Comments on “Tag the release”' }],
    active: undefined,
    synced: true,
  })
  return passage
}

const meta = {
  component: DocumentEditor,
  args: {
    document: toYDoc(text, 'full'),
    readOnly: false,
    findPeople: fn(async () => Promise.resolve([])),
  },
  render: (args) => <Commented {...args} />,
} satisfies Meta<typeof DocumentEditor>
export default meta
type Story = StoryObj<typeof meta>

export const ReaderComments: Story = {
  name: 'AC-E-01-1 a reader selects words and comments, the only button offered',
  args: { readOnly: true, onComment: fn<() => void>() },
  play: async ({ canvas, args }) => {
    await canvas.findByRole('textbox', { name: 'Document' })
    await waitFor(async () => {
      await expect(made.editor).toBeDefined()
    })
    made.editor?.commands.setTextSelection({ from: 1, to: 16 })
    const bar = await canvas.findByRole('toolbar', { name: 'Selection' })
    await expect(bar.querySelectorAll('button')).toHaveLength(1)
    await userEvent.click(await canvas.findByRole('button', { name: 'Comment' }))
    await expect(args.onComment).toHaveBeenCalled()
  },
}

export const PassageReached: Story = {
  name: 'AC-E-04-1 a passage marked in the text, reached by pointer and keyboard, detached once deleted',
  play: async ({ canvas }) => {
    await canvas.findByRole('textbox', { name: 'Document' })
    await waitFor(async () => {
      await expect(made.editor).toBeDefined()
    })
    const editor = made.editor
    if (editor === undefined) return
    markPassage(editor, 1, 16)
    const passage = await canvas.findByRole('button', { name: 'Comments on “Tag the release”' })
    await expect(passage).toHaveTextContent('Tag the release')
    await userEvent.click(passage)
    await expect(onGo).toHaveBeenLastCalledWith('t1', false)
    passage.focus()
    await userEvent.keyboard('{Enter}')
    await expect(onGo).toHaveBeenLastCalledWith('t1', true)
    editor.commands.insertContentAt(1, 'Now: ')
    await expect(
      await canvas.findByRole('button', { name: 'Comments on “Tag the release”' }),
    ).toHaveTextContent('Tag the release')
    editor.commands.deleteRange({ from: 6, to: 21 })
    await waitFor(async () => {
      await expect(onDetached).toHaveBeenLastCalledWith(new Set(['t1']))
    })
    await expect(canvas.queryByRole('button', { name: 'Comments on “Tag the release”' })).toBeNull()
  },
}
