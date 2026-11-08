// The search screen as the prototype shows it (FR-F-01 to FR-F-04): the words and the three filters, the results
// with their words marked, none found, the filters alone, before anything is asked, and without the connection;
// each story is also a test, with axe (decision-18).
import type { SearchResult } from '@homelab/contract/search'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent } from 'storybook/test'
import { SearchPage, type SearchAsked } from './search.tsx'

const found = (
  id: string,
  title: string,
  passage: SearchResult['passage'],
  more: Partial<SearchResult> = {},
): SearchResult => ({
  id,
  title,
  titleMarked: [{ text: title, marked: false }],
  collection: { id: 'c-team', name: 'Team' },
  updatedAt: '2026-11-06T09:48:00.000Z',
  archived: false,
  passage,
  ...more,
})

const meta = {
  component: SearchPage,
  args: {
    asked: { words: 'release', mine: false },
    collections: [
      { id: 'c-team', name: 'Team' },
      { id: 'c-handbook', name: 'Handbook' },
    ],
    tags: ['incident', 'onboarding', 'release'],
    now: new Date('2026-11-06T10:00:00.000Z'),
    offline: false,
    results: [
      found(
        'd1',
        'Release checklist',
        [
          { text: 'Before each ', marked: false },
          { text: 'release', marked: true },
          { text: ', go through this list with the person on call.', marked: false },
        ],
        {
          titleMarked: [
            { text: 'Release', marked: true },
            { text: ' checklist', marked: false },
          ],
        },
      ),
      found(
        'd2',
        'Meeting 26 September',
        [
          { text: 'Release', marked: true },
          { text: ' planning: the October ', marked: false },
          { text: 'release', marked: true },
          { text: ' moves to Tuesday.', marked: false },
        ],
        { archived: true, updatedAt: '2026-10-26T10:00:00.000Z' },
      ),
    ],
    onAsk: fn<(asked: SearchAsked) => void>(),
  },
} satisfies Meta<typeof SearchPage>
export default meta
type Story = StoryObj<typeof meta>

export const Results: Story = {
  name: 'AC-F-03-1 each result shows its title, collection, date and a passage with the words marked',
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('2 results')
    const first = canvas.getByRole('link', { name: 'Release checklist' })
    await expect(first).toHaveAttribute('href', '/documents/d1')
    await expect(canvas.getAllByText('release', { selector: 'mark' })).toHaveLength(2)
    await expect(canvas.getByText('Release', { selector: 'a mark' })).toBeVisible()
    await expect(canvas.getAllByText(/^Team · changed/)).toHaveLength(2)
  },
}

export const Archived: Story = {
  name: 'AC-F-01-1 an archived document found is marked as archived',
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('Archived')).toHaveLength(1)
  },
}

export const Typing: Story = {
  name: 'Words typed and filters chosen are asked for, by keyboard',
  args: { asked: { words: '', mine: false }, results: undefined },
  play: async ({ args, canvas }) => {
    const field = canvas.getByRole('searchbox', { name: 'Search every document you may read' })
    await userEvent.type(field, 'r')
    await expect(args.onAsk).toHaveBeenLastCalledWith({ words: 'r', mine: false })
    await userEvent.tab()
    await expect(canvas.getByRole('combobox', { name: 'Collection' })).toHaveFocus()
    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Collection' }), 'Handbook')
    await expect(args.onAsk).toHaveBeenLastCalledWith({
      words: '',
      collection: 'c-handbook',
      mine: false,
    })
    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Tag' }), 'incident')
    await expect(args.onAsk).toHaveBeenLastCalledWith({ words: '', tag: 'incident', mine: false })
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'Created by me' })).toHaveFocus()
    await userEvent.keyboard(' ')
    await expect(args.onAsk).toHaveBeenLastCalledWith({ words: '', mine: true })
  },
}

export const FiltersAlone: Story = {
  name: 'AC-F-04-1 the filters alone list documents',
  args: {
    asked: { words: '', collection: 'c-handbook', mine: true },
    results: [
      found('d3', 'Your first week', [{ text: 'Accounts and the handbook.', marked: false }]),
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('combobox', { name: 'Collection' })).toHaveValue('c-handbook')
    await expect(canvas.getByRole('button', { name: 'Created by me' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(canvas.getByRole('status')).toHaveTextContent('1 result')
  },
}

export const NoneFound: Story = {
  name: 'Nothing found says how search reads the words',
  args: { asked: { words: 'kubernetes', mine: false }, results: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('0 results')
    await expect(canvas.getByText(/Nothing found for “kubernetes”/)).toBeVisible()
  },
}

export const NothingAsked: Story = {
  name: 'Before anything is asked, a hint',
  args: { asked: { words: '', mine: false }, results: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Filters alone list documents/)).toBeVisible()
    await expect(canvas.queryByRole('status')).toBeNull()
  },
}

export const Offline: Story = {
  name: 'Without the connection, search says so',
  args: { offline: true, results: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Search needs the connection/)).toBeVisible()
  },
}

export const Narrow: Story = {
  name: 'At 360 px the filters wrap and nothing scrolls sideways',
  render: (args) => (
    <div style={{ width: 360 }}>
      <SearchPage {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const page = canvasElement.querySelector('section')
    await expect(page?.scrollWidth).toBeLessThanOrEqual(360)
  },
}

export const InItalian: Story = {
  globals: { language: 'it' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('2 risultati')
    await expect(canvas.getByRole('button', { name: 'Creati da me' })).toBeVisible()
  },
}
