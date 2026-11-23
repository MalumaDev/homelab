// The administration's Git page (FR-G-05, FR-G-12, FR-G-17); each story is also a test, with axe (decision-18).
import type { HostScan } from '@homelab/contract/ssh-hosts'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { AdminGit } from './admin-git.tsx'

const now = new Date('2026-11-24T10:00:00Z')

const meta = {
  component: AdminGit,
  args: {
    bindings: [
      {
        collection: { id: 'c-handbook', name: 'Handbook' },
        document: null,
        address: 'https://git.example.test/team/handbook.git',
        branch: 'main',
        folder: 'docs',
        fetchedAt: '2026-11-24T09:55:00Z',
        error: null,
      },
      {
        collection: { id: 'c-engineering', name: 'Engineering' },
        document: { id: 'd-runbooks', title: 'Runbooks' },
        address: 'ssh://git@git.example.test/ops/runbooks.git',
        branch: 'main',
        folder: 'docs',
        fetchedAt: '2026-11-24T08:00:00Z',
        error: 'git failed: The requested URL returned error: 403',
      },
    ],
    hosts: [
      {
        id: 'h-1',
        host: 'git.example.test',
        port: 22,
        type: 'ssh-ed25519',
        fingerprint: 'SHA256:G5xOK96ICeESUxZqG5dwXU7lffNWgL5iBEhqh6xMIX8',
        approvedBy: 'Ada Example',
        approvedAt: '2026-11-20T09:00:00Z',
      },
    ],
    now,
    onScan: fn<(host: string, port: number) => void>(),
    onApprove: fn<(scanned: HostScan) => void>(),
    onReject: fn<() => void>(),
    onRemoveHost: fn<(id: string) => void>(),
  },
} satisfies Meta<typeof AdminGit>
export default meta
type Story = StoryObj<typeof meta>

export const Listed: Story = {
  name: 'the bindings, a collection’s and a subtree’s, the one whose pushes fail said first, and the trusted hosts',
  play: async ({ canvasElement }) => {
    const page = within(canvasElement)
    await expect(page.getByRole('alert')).toHaveTextContent('1 bindings need attention')
    await expect(page.getByRole('link', { name: 'Engineering' })).toHaveAttribute(
      'href',
      '/collections/c-engineering',
    )
    await expect(page.getByRole('link', { name: 'Runbooks' })).toHaveAttribute(
      'href',
      '/documents/d-runbooks',
    )
    await expect(page.getByText(/Needs attention:/)).toBeVisible()
    await expect(page.getByText(/SHA256:G5xOK96/)).toBeVisible()
  },
}

export const Scanning: Story = {
  name: 'AC-G-05-1 a host scanned, its fingerprints shown to be checked, then approved',
  args: {
    scanned: {
      host: 'gitea.example.test',
      port: 2222,
      keys: [
        { type: 'ssh-ed25519', fingerprint: 'SHA256:synthetic0fingerprint0for0the0catalogue' },
      ],
    },
  },
  play: async ({ args, canvasElement }) => {
    const page = within(canvasElement)
    await expect(page.getByText('Fingerprints offered by gitea.example.test:2222')).toBeVisible()
    await userEvent.click(page.getByRole('button', { name: 'Approve host' }))
    await expect(args.onApprove).toHaveBeenCalled()
  },
}

export const Scan: Story = {
  name: 'a host to scan, on its port',
  play: async ({ args, canvasElement }) => {
    const page = within(canvasElement)
    await userEvent.type(page.getByLabelText(/Host to scan/), 'gitea.example.test')
    await userEvent.click(page.getByRole('button', { name: 'Scan' }))
    await expect(args.onScan).toHaveBeenCalledWith('gitea.example.test', 22)
  },
}

export const Empty: Story = {
  name: 'nothing bound yet, no host approved',
  args: { bindings: [], hosts: [] },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText(
        'No shared collection is bound yet. A git collection is bound from its page.',
      ),
    ).toBeVisible()
  },
}
