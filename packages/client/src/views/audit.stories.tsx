// The audit page, designed after the prototype's administration (S4 step 9), in the states the owner reviews
// before it is built: entries, filtered, many pages, empty, refused, loading, and in Italian; each story is
// also a test, with axe (decision-18).
import type { AuditEntry } from '@homelab/contract/audit'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { useState } from 'react'
import { AuditPage, type AuditPageProps, type ShownFilters } from './audit.tsx'

// The search held as the page will hold it: emptied once a member is chosen, with no one found then.
const Searching = (props: AuditPageProps) => {
  const [query, setQuery] = useState(props.memberQuery)
  return (
    <AuditPage
      {...props}
      memberQuery={query}
      membersFound={query === '' ? [] : props.membersFound}
      onMemberQuery={(typed) => {
        setQuery(typed)
        props.onMemberQuery(typed)
      }}
    />
  )
}

const entries: readonly AuditEntry[] = [
  {
    id: 7,
    at: '2026-10-15T02:00:00.000Z',
    actor: { id: 'system', name: '' },
    agent: null,
    action: 'backup.make',
    target: { kind: 'backup', id: 'homelab-2026-10-15T02-00-00Z', title: null },
    outcome: 'done',
  },
  {
    id: 6,
    at: '2026-10-14T16:20:00.000Z',
    actor: { id: 'm-ada', name: 'Ada Example' },
    agent: null,
    action: 'version.restore',
    target: { kind: 'document', id: 'd-release', title: 'Release checklist' },
    outcome: 'done',
  },
  {
    id: 5,
    at: '2026-10-14T16:02:00.000Z',
    actor: { id: 'm-ada', name: 'Ada Example' },
    agent: 'Release helper',
    action: 'document.version',
    target: { kind: 'document', id: 'd-release', title: 'Release checklist' },
    outcome: 'done',
  },
  {
    id: 4,
    at: '2026-10-14T15:40:00.000Z',
    actor: { id: 'm-bruno', name: 'Bruno Example' },
    agent: null,
    action: 'document.permissions',
    target: { kind: 'document', id: 'd-keys', title: 'Signing keys' },
    outcome: 'refused',
  },
  {
    id: 3,
    at: '2026-10-14T11:12:00.000Z',
    actor: { id: 'm-grace', name: 'Grace Example' },
    agent: null,
    action: 'collection.export',
    target: { kind: 'collection', id: 'c-ops', title: 'Operations' },
    outcome: 'done',
  },
  {
    id: 2,
    at: '2026-10-14T09:30:00.000Z',
    actor: { id: 'm-grace', name: 'Grace Example' },
    agent: null,
    action: 'document.delete',
    target: { kind: 'document', id: 'd-old', title: null },
    outcome: 'done',
  },
  {
    id: 1,
    at: '2026-10-14T09:00:00.000Z',
    actor: { id: 'm-grace', name: 'Grace Example' },
    agent: null,
    action: 'member.sign-in',
    target: { kind: 'member', id: 'm-grace', title: 'Grace Example' },
    outcome: 'done',
  },
]

const meta = {
  component: AuditPage,
  args: {
    refused: false,
    entries,
    hasMore: false,
    loadingMore: false,
    onMore: fn<() => void>(),
    filters: {},
    onFilters: fn<(filters: ShownFilters) => void>(),
    memberQuery: '',
    onMemberQuery: fn<(query: string) => void>(),
    membersFound: [],
    exportAddress: '/api/audit/export',
  },
} satisfies Meta<typeof AuditPage>
export default meta
type Story = StoryObj<typeof meta>

export const Entries: Story = {
  name: 'AC-D-11-1 an administrator reads who did what, to what, when and how it ended',
  play: async ({ canvas }) => {
    const table = canvas.getByRole('region', { name: 'Audit entries' })
    const rows = within(table).getAllByRole('row')
    await expect(rows).toHaveLength(8)
    // A scheduled backup, the system's own (NFR-031).
    await expect(rows[1]).toHaveTextContent('The system')
    await expect(rows[1]).toHaveTextContent('Made a backup')
    await expect(rows[1]).toHaveTextContent('homelab-2026-10-15T02-00-00Z')
    await expect(rows[2]).toHaveTextContent('Restored a version')
    await expect(rows[3]).toHaveTextContent('through agent Release helper')
    await expect(rows[4]).toHaveTextContent('Refused')
    await expect(rows[6]).toHaveTextContent('(gone)')
    await expect(canvas.getByRole('link', { name: 'Export as CSV' })).toHaveAttribute(
      'href',
      '/api/audit/export',
    )
  },
}

export const Filtering: Story = {
  name: 'AC-D-11-1 the filters chosen are reported: an action, a day, a document from its row',
  play: async ({ args, canvas, canvasElement }) => {
    // testing-library does not yet map <search> to its role, which the browser does.
    const filters = canvas.getByLabelText('Filter the audit')
    await userEvent.selectOptions(within(filters).getByLabelText('Action'), 'document.version')
    await expect(args.onFilters).toHaveBeenLastCalledWith({ action: 'document.version' })
    await userEvent.type(within(filters).getByLabelText('Agent'), 'R')
    await expect(args.onFilters).toHaveBeenLastCalledWith({ agent: 'R' })
    await userEvent.click(
      canvas.getAllByRole('button', { name: 'Only entries about Release checklist' })[0] ??
        canvasElement,
    )
    await expect(args.onFilters).toHaveBeenLastCalledWith({
      document: { id: 'd-release', title: 'Release checklist' },
    })
  },
}

export const Filtered: Story = {
  name: 'AC-D-11-1 the filters in use are shown, each removable, and all cleared at once',
  args: {
    filters: {
      member: { id: 'm-ada', name: 'Ada Example' },
      agent: 'Release helper',
      from: '2026-10-14',
      to: '2026-10-14',
    },
    entries: entries.filter((entry) => entry.agent === 'Release helper'),
    exportAddress: '/api/audit/export?member=m-ada&agent=Release+helper',
  },
  play: async ({ args, canvas }) => {
    await expect(canvas.queryByLabelText('Who')).toBeNull()
    await userEvent.click(canvas.getByRole('button', { name: 'Remove the filter on Ada Example' }))
    await expect(args.onFilters).toHaveBeenLastCalledWith({
      agent: 'Release helper',
      from: '2026-10-14',
      to: '2026-10-14',
    })
    await userEvent.click(canvas.getByRole('button', { name: 'Clear filters' }))
    await expect(args.onFilters).toHaveBeenLastCalledWith({})
  },
}

export const Who: Story = {
  name: 'AC-D-11-1 a member is found by name and chosen',
  render: (args) => <Searching {...args} />,
  args: {
    membersFound: [{ id: 'm-grace', name: 'Grace Example', email: 'grace@example.test' }],
  },
  play: async ({ args, canvas, canvasElement }) => {
    await userEvent.type(canvas.getByRole('combobox', { name: 'Who' }), 'gra')
    await expect(args.onMemberQuery).toHaveBeenLastCalledWith('gra')
    await userEvent.click(
      await within(canvasElement.ownerDocument.body).findByRole('option', {
        name: /Grace Example/,
      }),
    )
    await expect(args.onFilters).toHaveBeenLastCalledWith({
      member: { id: 'm-grace', name: 'Grace Example' },
    })
  },
}

export const ManyPages: Story = {
  name: 'older entries on request, a page at a time',
  args: { hasMore: true },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show older entries' }))
    await expect(args.onMore).toHaveBeenCalled()
  },
}

export const Empty: Story = {
  name: 'no entry matches the filters',
  args: { entries: [], filters: { action: 'share.revoke' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('No entries match these filters.')).toBeVisible()
  },
}

export const Loading: Story = {
  args: { entries: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Loading…')
  },
}

export const Refused: Story = {
  name: 'AC-D-11-1 a member who is not an administrator is told the area is not theirs',
  args: { refused: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: 'This area is for administrators' }),
    ).toBeVisible()
    await expect(canvas.queryByRole('region', { name: 'Audit entries' })).toBeNull()
  },
}

export const Italian: Story = {
  name: 'AC-D-11-1 the audit in Italian',
  globals: { language: 'it' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Audit' })).toBeVisible()
    await expect(canvas.getByRole('region', { name: 'Voci dell’audit' })).toHaveTextContent(
      'Ha ripristinato una versione',
    )
  },
}
