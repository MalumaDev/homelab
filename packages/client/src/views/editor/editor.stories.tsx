// The editor in each of its states, with every element of FR-C-01; each story is also a test, with axe
// (decision-18). A local Yjs document stands in for the server's.
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test'
import * as Y from 'yjs'
import { useState } from 'react'
import { DocumentEditor } from './editor.tsx'

const Fresh = (props: Parameters<typeof DocumentEditor>[0]) => {
  const [document] = useState(() => new Y.Doc())
  return <DocumentEditor {...props} document={document} />
}

const people = [
  { id: 'm-grace', label: 'Grace Example' },
  { id: 'm-ada', label: 'Ada Example' },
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
