// A document's history as the prototype shows it: the versions with their number, authors and date, two of
// them compared with the words added and removed, and a restore asked and confirmed by an editor; each story
// is also a test, with axe (decision-18).
import type { VersionSummary } from '@homelab/contract/history'
import { documentChanges } from '@homelab/editor-schema/diff'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { HistoryDialog } from './history.tsx'

const said = (...paragraphs: readonly string[]) => ({
  type: 'doc',
  content: paragraphs.map((text) => ({ type: 'paragraph', content: [{ type: 'text', text }] })),
})

const versions: readonly VersionSummary[] = [
  {
    id: 'v3',
    number: 3,
    createdAt: '2026-10-14T09:02:00.000Z',
    authors: [],
    outside: 'Someone <s@example.test>',
    restoredFrom: null,
  },
  {
    id: 'v2',
    number: 2,
    createdAt: '2026-10-14T09:01:00.000Z',
    authors: [
      { name: 'Ada Example', agent: null },
      { name: 'Release helper', agent: 'token-1' },
    ],
    outside: null,
    restoredFrom: null,
  },
  {
    id: 'v1',
    number: 1,
    createdAt: '2026-10-14T09:00:00.000Z',
    authors: [{ name: 'Grace Example', agent: null }],
    outside: null,
    restoredFrom: null,
  },
]

const meta = {
  component: HistoryDialog,
  args: {
    title: 'Release checklist',
    isOpen: true,
    onClose: fn<() => void>(),
    versions,
    from: 1,
    to: 3,
    onCompare: fn<(from: number, to: number) => void>(),
    changes: documentChanges(
      said('Tag the release.', 'Watch the health check for five minutes.', 'Freeze merges.'),
      said('Tag the release, signed.', 'Watch the health check for ten minutes.'),
    ),
    editable: true,
    restoring: false,
    failed: false,
    onRestore: fn<(number: number) => void>(),
  },
} satisfies Meta<typeof HistoryDialog>
export default meta
type Story = StoryObj<typeof meta>

export const Reader: Story = {
  name: 'AC-D-03-1 AC-D-04-1 a reader sees the versions and the words added and removed',
  args: { editable: false },
  play: async ({ canvasElement }) => {
    const dialog = within(canvasElement.ownerDocument.body).getByRole('dialog', {
      name: 'History: Release checklist',
    })
    const list = within(dialog).getByRole('radiogroup', { name: 'Versions' })
    const choices = within(list).getAllByRole('radio')
    await expect(choices).toHaveLength(3)
    await expect(list).toHaveTextContent('Current (3)')
    await expect(list).toHaveTextContent('Someone <s@example.test>')
    await expect(list).toHaveTextContent('Ada Example, Release helper (agent)')
    await expect(within(list).getByRole('radio', { name: /^1 · Grace Example/ })).toBeChecked()
    const difference = within(dialog).getByRole('region', { name: 'Version 1 compared with 3' })
    const added = [...difference.querySelectorAll('ins')].map((each) => each.textContent)
    const removed = [...difference.querySelectorAll('del')].map((each) => each.textContent)
    await expect(added.join('')).toContain('signed.')
    await expect(added.join('')).toContain('ten')
    await expect(removed.join('')).toContain('five')
    await expect(removed.join('')).toContain('Freeze merges.')
    await expect(dialog).toHaveTextContent('Only editors restore a version.')
    await expect(within(dialog).queryByRole('button', { name: /Restore/ })).toBeNull()
  },
}

export const Choose: Story = {
  name: 'AC-D-04-1 a version chosen is compared with the current one, any two by their numbers',
  play: async ({ args, canvasElement }) => {
    const dialog = within(canvasElement.ownerDocument.body).getByRole('dialog')
    await userEvent.click(within(dialog).getByRole('radio', { name: /^2 · / }))
    await expect(args.onCompare).toHaveBeenLastCalledWith(2, 3)
    await userEvent.selectOptions(within(dialog).getByLabelText('Compare'), '2')
    await expect(args.onCompare).toHaveBeenLastCalledWith(2, 3)
    await userEvent.selectOptions(within(dialog).getByLabelText('with'), '1')
    await expect(args.onCompare).toHaveBeenLastCalledWith(1, 1)
  },
}

export const Ask: Story = {
  name: 'AC-D-05-1 an editor is asked before a version is restored, and may cancel',
  play: async ({ args, canvasElement }) => {
    const dialog = within(canvasElement.ownerDocument.body).getByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Restore version 1' }))
    const question = within(dialog).getByRole('alert')
    await expect(question).toHaveTextContent(
      'Restore version 1? It is recorded as version 4; every later version stays in the history.',
    )
    await expect(within(question).getByRole('button', { name: 'Restore' })).toHaveFocus()
    await userEvent.click(within(question).getByRole('button', { name: 'Cancel' }))
    await expect(within(dialog).queryByRole('alert')).toBeNull()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Restore version 1' }))
    await userEvent.keyboard('{Enter}')
    await expect(args.onRestore).toHaveBeenCalledWith(1)
  },
}

export const Current: Story = {
  name: 'the current version is not restored, it is already the text',
  args: { from: 3, to: 3, changes: documentChanges(said('Same.'), said('Same.')) },
  play: async ({ canvasElement }) => {
    const dialog = within(canvasElement.ownerDocument.body).getByRole('dialog')
    await expect(within(dialog).queryByRole('button', { name: /Restore/ })).toBeNull()
    await expect(within(dialog).getByRole('region', { name: /compared/ })).toHaveTextContent(
      'Same.',
    )
  },
}

export const Done: Story = {
  name: 'AC-D-05-1 the restore done, said as the new version it is',
  args: {
    versions: [
      {
        id: 'v4',
        number: 4,
        createdAt: '2026-10-14T09:03:00.000Z',
        authors: [{ name: 'Ada Example', agent: null }],
        outside: null,
        restoredFrom: 1,
      },
      ...versions,
    ],
    from: 3,
    to: 4,
    restored: { from: 1, as: 4 },
  },
  play: async ({ canvasElement }) => {
    const dialog = within(canvasElement.ownerDocument.body).getByRole('dialog')
    await expect(within(dialog).getByRole('status')).toHaveTextContent(
      'Version 1 restored as version 4.',
    )
    // The question's button gone, focus stays in the dialog, on what was done (as the prototype does).
    await expect(within(dialog).getByRole('status')).toHaveFocus()
    await expect(within(dialog).getByRole('radiogroup')).toHaveTextContent(
      'restored from version 1',
    )
  },
}

export const Failed: Story = {
  name: 'a restore that failed is said, and may be tried again',
  args: { failed: true },
  play: async ({ canvasElement }) => {
    const dialog = within(canvasElement.ownerDocument.body).getByRole('dialog')
    await expect(within(dialog).getByRole('alert')).toHaveTextContent(
      'The version could not be restored. Try again.',
    )
    await expect(within(dialog).getByRole('button', { name: 'Restore version 1' })).toBeEnabled()
  },
}

export const Loading: Story = {
  name: 'the difference while it is read',
  args: { changes: undefined },
  play: async ({ canvasElement }) => {
    const dialog = within(canvasElement.ownerDocument.body).getByRole('dialog')
    await expect(within(dialog).getByRole('status')).toHaveTextContent('Loading…')
  },
}

export const Empty: Story = {
  name: 'a document with no version yet says so',
  args: { versions: [], changes: undefined },
  play: async ({ canvasElement }) => {
    const dialog = within(canvasElement.ownerDocument.body).getByRole('dialog')
    await expect(dialog).toHaveTextContent('No versions yet')
  },
}

export const Italian: Story = {
  name: 'AC-D-03-1 the history in Italian',
  globals: { language: 'it' },
  play: async ({ canvasElement }) => {
    const dialog = within(canvasElement.ownerDocument.body).getByRole('dialog', {
      name: 'Cronologia: Release checklist',
    })
    await expect(within(dialog).getByRole('radiogroup', { name: 'Versioni' })).toHaveTextContent(
      'Attuale (3)',
    )
    await expect(
      within(dialog).getByRole('button', { name: 'Ripristina la versione 1' }),
    ).toBeVisible()
  },
}

// A runbook's heading and checklist: each item a block of its own, the heading drawn as one.
const runbook = (items: readonly string[]) => ({
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Before you start' }] },
    {
      type: 'bulletList',
      content: items.map((text) => ({
        type: 'listItem',
        content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
      })),
    },
  ],
})

export const Structure: Story = {
  name: 'AC-D-04-1 a list’s items and a heading drawn as the document draws them',
  args: {
    changes: documentChanges(
      runbook(['Confirm the alert is not a false positive', 'Tell the on-call channel']),
      runbook(['Confirm the alert is not a false positive', 'Tell the on-call channel now']),
    ),
  },
  play: async ({ canvasElement }) => {
    const shown = within(canvasElement.ownerDocument.body).getByRole('region', {
      name: 'Version 1 compared with 3',
    })
    await expect(within(shown).getByText('Before you start')).toBeVisible()
    await expect(within(shown).getByText('Confirm the alert is not a false positive')).toBeVisible()
  },
}

export const FirstVersion: Story = {
  name: 'AC-D-03-1 the first version alone says there is nothing to compare it with',
  args: { versions: versions.slice(2), from: 1, to: 1 },
  play: async ({ canvasElement }) => {
    const dialog = within(canvasElement.ownerDocument.body).getByRole('dialog')
    await expect(within(dialog).getByText(/This is the first version/)).toBeVisible()
  },
}
