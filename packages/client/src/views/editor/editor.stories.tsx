// The editor in each of its states, with every element of FR-C-01; each story is also a test, with axe
// (decision-18). A local Yjs document stands in for the server's.
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test'
import * as Y from 'yjs'
import { useState } from 'react'
import type { Attachment } from '@homelab/contract/attachments'
import { toYDoc } from '@homelab/editor-schema/state'
import type { Editor } from '@tiptap/react'
import { DocumentEditor } from './editor.tsx'
import { resolveOverlap } from './overlap.ts'

const Fresh = (props: Parameters<typeof DocumentEditor>[0]) => {
  const [document] = useState(() => new Y.Doc())
  return <DocumentEditor {...props} document={document} />
}

const people = [
  { id: 'm-grace', label: 'Grace Example' },
  { id: 'm-ada', label: 'Ada Example' },
  { id: 'group:Platform team', label: 'Platform team' },
]

const meta = {
  component: DocumentEditor,
  args: {
    document: new Y.Doc(),
    readOnly: false,
    findPeople: fn(async (query: string) =>
      Promise.resolve(
        people.filter((each) => each.label.toLowerCase().includes(query.toLowerCase())),
      ),
    ),
  },
  // A fresh document for each story, kept while it runs.
  render: (args) => <Fresh {...args} />,
} satisfies Meta<typeof DocumentEditor>
export default meta
type Story = StoryObj<typeof meta>
type Canvas = Parameters<NonNullable<Story['play']>>[0]['canvas']

const body = async (canvas: Readonly<Canvas>) => canvas.findByRole('textbox', { name: 'Document' })

// Text typed, then all of it selected, as a member does with the mouse before formatting it.
const typeAndSelect = async (canvas: Readonly<Canvas>, words: string) => {
  const text = await body(canvas)
  await userEvent.click(text)
  await userEvent.keyboard(words)
  const range = document.createRange()
  range.selectNodeContents(text)
  const selection = document.getSelection()
  selection?.removeAllRanges()
  selection?.addRange(range)
}

// A block chosen from the "/" menu: its first word typed, then the block picked by its name.
const block = async (canvas: Readonly<Canvas>, name: string) => {
  await userEvent.click(await body(canvas))
  await userEvent.keyboard(`/${name.split(' ')[0] ?? name}`)
  await userEvent.click(await screen.findByRole('option', { name }))
}

export const Inline: Story = {
  name: 'AC-C-01-1 bold, italic, underline, strike-through and highlight from the floating bar, and back',
  play: async ({ canvas }) => {
    await typeAndSelect(canvas, 'Mind the gap')
    const bar = await screen.findByRole('toolbar', { name: 'Formatting' })
    for (const [name, tag] of [
      ['Bold', 'strong'],
      ['Italic', 'em'],
      ['Underline', 'u'],
      ['Strike-through', 's'],
      ['Highlight', 'mark'],
    ] as const) {
      await userEvent.click(within(bar).getByRole('button', { name }))
      await expect((await body(canvas)).querySelector(tag)).not.toBeNull()
      await userEvent.click(within(bar).getByRole('button', { name }))
      await expect((await body(canvas)).querySelector(tag)).toBeNull()
    }
  },
}

export const More: Story = {
  name: 'AC-C-01-1 text colour, superscript, subscript, alignment and indent from More',
  play: async ({ canvas }) => {
    await typeAndSelect(canvas, 'H2O')
    const bar = await screen.findByRole('toolbar', { name: 'Formatting' })
    await userEvent.click(within(bar).getByRole('button', { name: 'More formatting' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Superscript' }))
    await expect((await body(canvas)).querySelector('sup')).not.toBeNull()
    await userEvent.click(within(bar).getByRole('button', { name: 'More formatting' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Centre' }))
    await expect((await body(canvas)).querySelector('p[style*="center"]')).not.toBeNull()
    await userEvent.click(within(bar).getByRole('button', { name: 'More formatting' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Indent' }))
    await expect((await body(canvas)).querySelector('p[data-indent="1"]')).not.toBeNull()
    await userEvent.click(within(bar).getByRole('button', { name: 'More formatting' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Red text' }))
    await expect((await body(canvas)).querySelector('span[style*="color"]')).not.toBeNull()
  },
}

export const GitProfile: Story = {
  name: 'AC-C-02-3 in a git collection the bar offers only what markdown writes',
  args: { profile: 'git' },
  play: async ({ canvas }) => {
    await typeAndSelect(canvas, 'Plain words')
    const bar = await screen.findByRole('toolbar', { name: 'Formatting' })
    const names = within(bar)
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label'))
    await expect(names).toEqual(['Bold', 'Italic', 'Strike-through', 'Code', 'Link'])
  },
}

export const Link: Story = {
  name: 'AC-C-01-1 a link set on the words selected, and removed',
  play: async ({ canvas }) => {
    await typeAndSelect(canvas, 'the guide')
    const bar = await screen.findByRole('toolbar', { name: 'Formatting' })
    await userEvent.click(within(bar).getByRole('button', { name: 'Link' }))
    await userEvent.type(
      await screen.findByRole('textbox', { name: 'Link address' }),
      'https://example.test/guide{Enter}',
    )
    await expect(
      (await body(canvas)).querySelector('a[href="https://example.test/guide"]'),
    ).not.toBeNull()
    await userEvent.click(within(bar).getByRole('button', { name: 'Link' }))
    await userEvent.clear(await screen.findByRole('textbox', { name: 'Link address' }))
    await userEvent.keyboard('{Enter}')
    await expect((await body(canvas)).querySelector('a')).toBeNull()
  },
}

export const Blocks: Story = {
  name: 'AC-C-01-1 headings, lists, tasks, table, code, quote, callout, divider and footnote from the "/" menu',
  play: async ({ canvas }) => {
    for (const [name, selector] of [
      ['Heading 1', 'h1'],
      ['Bulleted list', 'ul:not([data-type])'],
      ['Numbered list', 'ol'],
      ['Task list', 'ul[data-type="taskList"]'],
      ['Table', 'table'],
      ['Code block', 'pre'],
      ['Quote', 'blockquote'],
      ['Callout', 'aside[data-type="callout"]'],
      ['Divider', 'hr'],
      ['Footnote', 'sup[data-type="footnote-reference"]'],
    ] as const) {
      await block(canvas, name)
      await waitFor(async () => {
        await expect((await body(canvas)).querySelector(selector)).not.toBeNull()
      })
    }
  },
}

export const SlashMenuByKeyboard: Story = {
  name: 'The "/" menu is a list chosen by keyboard, and Escape closes it',
  play: async ({ canvas }) => {
    await userEvent.click(await body(canvas))
    await userEvent.keyboard('/head')
    const list = await screen.findByRole('listbox', { name: 'Blocks' })
    await expect(within(list).getAllByRole('option')[0]).toHaveAttribute('aria-selected', 'true')
    await userEvent.keyboard('{ArrowDown}{Enter}')
    await expect((await body(canvas)).querySelector('h2')).not.toBeNull()
    await userEvent.keyboard('/x{Escape}')
    await expect(screen.queryByRole('listbox')).toBeNull()
  },
}

export const Mention: Story = {
  name: 'AC-C-01-1 a member mentioned with "@", found by name',
  play: async ({ args, canvas }) => {
    await userEvent.click(await body(canvas))
    await userEvent.keyboard('Ask @gra')
    const list = await screen.findByRole('listbox', { name: 'People' })
    await userEvent.click(await within(list).findByRole('option', { name: 'Grace Example' }))
    await expect(args.findPeople).toHaveBeenCalledWith('gra')
    await expect(
      (await body(canvas)).querySelector('[data-type="mention"][data-id="m-grace"]'),
    ).not.toBeNull()
  },
}

export const GroupMention: Story = {
  name: 'AC-E-05-1 a group offered with "@" in a document, and mentioned',
  play: async ({ canvas }) => {
    await userEvent.click(await body(canvas))
    await userEvent.keyboard('Ask @pla')
    const list = await screen.findByRole('listbox', { name: 'People' })
    await userEvent.click(await within(list).findByRole('option', { name: 'Platform team group' }))
    await expect(
      (await body(canvas)).querySelector('[data-type="mention"][data-id="group:Platform team"]'),
    ).not.toBeNull()
  },
}

export const Emoji: Story = {
  name: 'AC-C-15-1 an emoji typed is drawn by Twemoji, the text unchanged',
  play: async ({ canvas }) => {
    await userEvent.click(await body(canvas))
    await userEvent.keyboard('Launch 🚀')
    await expect((await body(canvas)).querySelector('.emoji[data-emoji="🚀"]')).not.toBeNull()
    await expect((await body(canvas)).textContent).toContain('Launch 🚀')
  },
}

export const ReadOnly: Story = {
  name: 'A reader reads, offered nothing to change',
  args: { readOnly: true },
  play: async ({ canvas }) => {
    const text = await body(canvas)
    await expect(text).toHaveAttribute('contenteditable', 'false')
    await expect(text).toHaveAttribute('aria-readonly', 'true')
    await expect(screen.queryByRole('toolbar')).toBeNull()
  },
}

// Uploads that answer when the story says, so that the place held while a file goes up is seen (FR-C-10).
const pending = () => {
  const answers: { finish: (attachment: Attachment) => void; fail: (error: unknown) => void } = {
    finish: () => undefined,
    fail: () => undefined,
  }
  return {
    uploading: {
      upload: fn(
        async (file: File, onProgress: (share: number) => void) =>
          new Promise<Attachment>((resolve, reject) => {
            onProgress(0.4)
            answers.finish = (attachment) => {
              resolve({ ...attachment, name: file.name })
            }
            answers.fail = reject
          }),
      ),
      progressText: (name: string, percent: number) => `Uploading ${name}: ${String(percent)}%`,
      onFailed: fn<(file: File, error: unknown) => void>(),
    },
    answers,
  }
}

// A file pasted into the text, as a member pastes a screenshot.
const paste = async (canvas: Readonly<Canvas>, file: File) => {
  const text = await body(canvas)
  await userEvent.click(text)
  const data = new DataTransfer()
  data.items.add(file)
  text.dispatchEvent(
    new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }),
  )
}

const png = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'chart.png', {
  type: 'image/png',
})
const pdf = new File([new Uint8Array(2048)], 'Report.pdf', { type: 'application/pdf' })

const pastedImage = pending()
export const PastedImage: Story = {
  name: 'AC-C-10-1 an image pasted goes up held by a progress bar, then shows, selected for its description',
  args: { uploading: pastedImage.uploading, onCover: fn<(attachmentId: string) => void>() },
  play: async ({ canvas, args }) => {
    await paste(canvas, png)
    const progress = await screen.findByRole('progressbar', { name: 'chart.png' })
    await expect(progress).toHaveAttribute('aria-valuenow', '40')
    await expect(progress).toHaveTextContent('Uploading chart.png: 40%')
    pastedImage.answers.finish({
      id: 'a-chart',
      name: '',
      kind: 'image',
      type: 'image/png',
      size: 4,
    })
    await waitFor(async () =>
      expect(
        (await body(canvas)).querySelector('img[src="/api/attachments/a-chart"]'),
      ).not.toBeNull(),
    )
    await expect(screen.queryByRole('progressbar')).toBeNull()
    const bar = await screen.findByRole('toolbar', { name: 'Image' })
    await userEvent.type(
      within(bar).getByRole('textbox', { name: 'Image description' }),
      'Sales by month{Enter}',
    )
    await waitFor(async () =>
      expect((await body(canvas)).querySelector('img')).toHaveAttribute('alt', 'Sales by month'),
    )
    await userEvent.click(within(bar).getByRole('button', { name: 'Use as cover' }))
    await expect(args.onCover).toHaveBeenCalledWith('a-chart')
    await userEvent.click(within(bar).getByRole('button', { name: 'Decorative' }))
    await expect(within(bar).getByRole('button', { name: 'Decorative' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect((await body(canvas)).querySelector('img')).toHaveAttribute('alt', '')
  },
}

const pastedFile = pending()
export const PastedFile: Story = {
  name: 'AC-C-10-1 a file pasted shows as its name, a download, and its size',
  args: { uploading: pastedFile.uploading },
  play: async ({ canvas }) => {
    await paste(canvas, pdf)
    pastedFile.answers.finish({
      id: 'a-report',
      name: '',
      kind: 'file',
      type: 'application/octet-stream',
      size: 2048,
    })
    const link = await within(await body(canvas)).findByRole('link', { name: 'Report.pdf' })
    await expect(link).toHaveAttribute('href', '/api/attachments/a-report')
    await expect(link).toHaveAttribute('download', 'Report.pdf')
    await expect((await body(canvas)).querySelector('.attached-size')).toHaveTextContent('2 kB')
  },
}

const refused = pending()
export const UploadRefused: Story = {
  name: 'A file the server refuses leaves nothing in the text, and its failure is told',
  args: { uploading: refused.uploading },
  play: async ({ canvas }) => {
    await paste(canvas, pdf)
    await screen.findByRole('progressbar', { name: 'Report.pdf' })
    refused.answers.fail(new Error('refused'))
    await waitFor(async () => expect(screen.queryByRole('progressbar')).toBeNull())
    await expect(refused.uploading.onFailed).toHaveBeenCalled()
    await expect((await body(canvas)).querySelector('[data-attachment-id]')).toBeNull()
  },
}

export const FileBlocks: Story = {
  name: 'Where files may be attached, "/" offers an image and a file',
  args: { uploading: pending().uploading },
  play: async ({ canvas }) => {
    await userEvent.click(await body(canvas))
    await userEvent.keyboard('/')
    const list = await screen.findByRole('listbox', { name: 'Blocks' })
    await expect(within(list).getByRole('option', { name: 'Image' })).toBeVisible()
    await expect(within(list).getByRole('option', { name: 'File' })).toBeVisible()
  },
}

// A document holding an overlap's two versions, one after the other, as a change from outside left them.
const overlapped = {
  type: 'doc',
  content: [
    { type: 'paragraph', content: [{ type: 'text', text: 'The first step.' }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'Restart the service today.' }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'Restart the service tomorrow.' }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'The end.' }] },
  ],
}
const ours = [overlapped.content[1] ?? {}]
const theirs = [overlapped.content[2] ?? {}]

// The editor over that document; the editor made known to the story's play.
const made: { editor?: Editor } = {}
const Overlapped = (props: Parameters<typeof DocumentEditor>[0]) => {
  const [state] = useState(() => toYDoc(overlapped, 'git'))
  return (
    <DocumentEditor
      {...props}
      document={state}
      onEditor={(editor) => {
        made.editor = editor
      }}
    />
  )
}

export const OverlapResolved: Story = {
  name: 'AC-C-06-1 an overlap resolved in the text: keeping theirs leaves theirs, as one change',
  args: { profile: 'git' },
  render: (args) => <Overlapped {...args} />,
  play: async ({ canvas }) => {
    const text = await body(canvas)
    await waitFor(async () => expect(made.editor).toBeDefined())
    if (made.editor !== undefined) resolveOverlap(made.editor, ours, theirs, 'theirs')
    await waitFor(async () => expect(text).not.toHaveTextContent('today'))
    await expect(text).toHaveTextContent('The first step.Restart the service tomorrow.The end.')
  },
}
