// The command palette as the prototype shows it (FR-F-08): documents by title as typed, then the actions, the
// full search first; chosen by keyboard; each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useState } from 'react'
import { expect, fn, screen, userEvent, within } from 'storybook/test'
import { Palette, type PaletteAction } from './palette.tsx'

const meta = {
  component: Palette,
  args: {
    isOpen: true,
    onOpenChange: fn<(open: boolean) => void>(),
    query: 'relea',
    onQuery: fn<(query: string) => void>(),
    documents: [
      { id: 'd1', title: 'Release checklist', collection: 'Team' },
      { id: 'd2', title: 'Pre-release notes', collection: 'Ada’s notes' },
    ],
    otherLanguage: 'it',
    onOpen: fn<(id: string) => void>(),
    onAction: fn<(action: PaletteAction) => void>(),
  },
} satisfies Meta<typeof Palette>
export default meta
type Story = StoryObj<typeof meta>

export const Documents: Story = {
  name: 'AC-F-08-1 part of a title offers the documents, the first active; choosing one by keyboard opens it',
  play: async ({ args }) => {
    const palette = within(await screen.findByRole('dialog'))
    await expect(palette.getByRole('searchbox')).toHaveFocus()
    const options = palette.getAllByRole('option')
    await expect(options.map((option) => option.textContent)).toEqual([
      'Release checklistTeam',
      'Pre-release notesAda’s notes',
      'Search every document for “relea”',
    ])
    await userEvent.keyboard('{ArrowDown}{Enter}')
    await expect(args.onOpen).toHaveBeenCalledWith('d2')
  },
}

export const SearchEverything: Story = {
  name: 'The full search for what was typed comes first among the actions',
  args: { documents: [] },
  play: async ({ args }) => {
    const palette = within(await screen.findByRole('dialog'))
    await expect(palette.getAllByRole('option')).toHaveLength(1)
    await userEvent.keyboard('{Enter}')
    await expect(args.onAction).toHaveBeenCalledWith('search')
  },
}

export const Actions: Story = {
  name: 'With nothing typed, the actions: search, home, theme, language',
  args: { query: '', documents: [] },
  play: async ({ args }) => {
    const palette = within(await screen.findByRole('dialog'))
    await expect(palette.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Search every document',
      'Go to home',
      'Switch between light and dark',
      'Passa all’italiano',
    ])
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    await expect(args.onAction).toHaveBeenCalledWith('theme')
  },
}

export const Typing: Story = {
  name: 'Typing asks for the titles; the actions are narrowed by their words',
  render: function Render(args) {
    const [query, setQuery] = useState('')
    return <Palette {...args} query={query} onQuery={setQuery} documents={[]} />
  },
  play: async () => {
    const palette = within(await screen.findByRole('dialog'))
    await userEvent.keyboard('home')
    await expect(palette.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Search every document for “home”',
      'Go to home',
    ])
  },
}

export const DocumentsArriving: Story = {
  name: 'AC-F-08-1 documents found after typing come first, and Enter opens the first',
  render: function Render(args) {
    const [query, setQuery] = useState('')
    const [documents, setDocuments] = useState<typeof args.documents>([])
    // The server answers after the last key, as it does.
    useEffect(() => {
      const answer = setTimeout(() => {
        // A shorter word finds another document first, kept shown until the next answer.
        if (query === 'relea') setDocuments(args.documents)
        else if (query.startsWith('re'))
          setDocuments([{ id: 'd9', title: 'Remote access', collection: 'Team' }])
      }, 60)
      return () => {
        clearTimeout(answer)
      }
    }, [query, args.documents])
    return <Palette {...args} query={query} onQuery={setQuery} documents={documents} />
  },
  play: async ({ args }) => {
    const palette = within(await screen.findByRole('dialog'))
    await userEvent.keyboard('re')
    await palette.findByRole('option', { name: /Remote access/ })
    await userEvent.keyboard('lea')
    await palette.findByRole('option', { name: /Release checklist/ })
    await userEvent.keyboard('{Enter}')
    await expect(args.onOpen).toHaveBeenCalledWith('d1')
  },
}

export const InItalian: Story = {
  globals: { language: 'it' },
  args: { otherLanguage: 'en' },
  play: async () => {
    const palette = within(await screen.findByRole('dialog'))
    await expect(palette.getByText('Cerca “relea” in tutti i documenti')).toBeVisible()
  },
}
