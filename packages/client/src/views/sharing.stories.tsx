// The public link of a document, the links a member may see, and what a link shows without a session, in
// the states of the agreed prototype; each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, within } from 'storybook/test'
import { useState } from 'react'
import { shareDrawing } from './address.ts'
import { DrawnDocument } from './drawn-document.tsx'
import { LinksPage, PublicDocument, PublicLinkPanel, ShareGone } from './sharing.tsx'

// A shared document with a colour and merged cells, what markdown would lose (FR-B-24).
const sharedContent = {
  type: 'doc',
  content: [
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Ask for an account on the ' },
        {
          type: 'text',
          text: 'first day',
          marks: [{ type: 'textStyle', attrs: { color: 'var(--hue-red-ink)' } }],
        },
        { type: 'text', text: '.' },
      ],
    },
    {
      type: 'table',
      content: [
        {
          type: 'tableRow',
          content: [
            {
              type: 'tableHeader',
              attrs: { colspan: 2 },
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Who' }] }],
            },
          ],
        },
        {
          type: 'tableRow',
          content: [
            {
              type: 'tableCell',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Ada' }] }],
            },
            {
              type: 'tableCell',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Grace' }] }],
            },
          ],
        },
      ],
    },
  ],
}

const link = {
  id: 's1',
  token: 'q3V9x7LmT2cR8wYf0PzAq3V9x7LmT2cR',
  createdAt: '2026-10-08T09:30:00.000Z',
  views: 3,
}

const meta = {
  component: PublicLinkPanel,
  args: {
    origin: 'https://kb.example.test',
    onCreate: fn<() => void>(),
    onCopy: fn<(url: string) => void>(),
    onRevoke: fn<() => void>(),
  },
} satisfies Meta<typeof PublicLinkPanel>
export default meta
type Story = StoryObj<typeof meta>

export const NoLink: Story = {
  play: async ({ args, canvas }) => {
    await expect(canvas.getByText(/Anyone with the link reads this document/)).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Create public link' }))
    await expect(args.onCreate).toHaveBeenCalled()
  },
}

// The panel as the dialog holds it: the link made or revoked when asked.
const Live = (props: Parameters<typeof PublicLinkPanel>[0]) => {
  const [live, setLive] = useState<typeof link>()
  return (
    <PublicLinkPanel
      {...props}
      {...(live === undefined ? {} : { link: live })}
      onCreate={() => {
        setLive(link)
      }}
      onRevoke={() => {
        setLive(undefined)
      }}
    />
  )
}

export const ByKeyboard: Story = {
  name: 'By keyboard, a link made puts the focus on Copy, and one revoked on Create (NFR-020)',
  render: (args) => <Live {...args} />,
  play: async ({ canvas }) => {
    canvas.getByRole('button', { name: 'Create public link' }).focus()
    await userEvent.keyboard('{Enter}')
    await expect(canvas.getByRole('button', { name: 'Copy' })).toHaveFocus()
    canvas.getByRole('button', { name: 'Revoke link' }).focus()
    await userEvent.keyboard('{Enter}')
    await userEvent.click(
      within(canvas.getByRole('alert')).getByRole('button', { name: 'Revoke link' }),
    )
    await expect(canvas.getByRole('button', { name: 'Create public link' })).toHaveFocus()
  },
}

export const WithLink: Story = {
  args: { link },
  play: async ({ args, canvas }) => {
    const address = canvas.getByRole('textbox', { name: 'Public link address' })
    await expect(address).toHaveValue(`https://kb.example.test/s/${link.token}`)
    await expect(address).toHaveAttribute('readonly')
    await expect(canvas.getByText(/3 views/)).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Copy' }))
    await expect(args.onCopy).toHaveBeenCalledWith(`https://kb.example.test/s/${link.token}`)
  },
}

export const RevokeAsked: Story = {
  name: 'Revoking asks first, in red, and says what happens',
  args: { link },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Revoke link' }))
    const alert = canvas.getByRole('alert')
    await expect(alert).toHaveTextContent(/stops working at once/)
    await userEvent.click(within(alert).getByRole('button', { name: 'Cancel' }))
    await expect(args.onRevoke).not.toHaveBeenCalled()
    await userEvent.click(canvas.getByRole('button', { name: 'Revoke link' }))
    await userEvent.click(
      within(canvas.getByRole('alert')).getByRole('button', { name: 'Revoke link' }),
    )
    await expect(args.onRevoke).toHaveBeenCalled()
  },
}

export const InItalian: Story = {
  globals: { language: 'it' },
  args: { link },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Copia' })).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Revoca il link' })).toBeVisible()
  },
}

export const Links: StoryObj<typeof LinksPage> = {
  render: (args) => <LinksPage {...args} />,
  args: {
    links: [
      {
        id: 's1',
        documentId: 'd1',
        documentTitle: 'Onboarding checklist',
        collectionId: 'c1',
        createdBy: 'm1',
        createdAt: '2026-10-08T09:30:00.000Z',
        views: 3,
      },
      {
        id: 's2',
        documentId: 'd2',
        documentTitle: 'Architecture notes',
        collectionId: 'c1',
        createdBy: 'm1',
        createdAt: '2026-09-26T16:00:00.000Z',
        views: 41,
      },
    ],
    onRevoke: fn<(id: string) => void>(),
  },
  play: async ({ args, canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'Your public links' })).toBeVisible()
    const items = within(canvas.getByRole('list', { name: 'Your public links' })).getAllByRole(
      'listitem',
    )
    await expect(items).toHaveLength(2)
    const second = items.at(1)
    if (second === undefined) throw new Error('two links expected')
    await expect(within(second).getByRole('link', { name: 'Architecture notes' })).toBeVisible()
    await expect(within(second).getByText(/41 views/)).toBeVisible()
    await userEvent.click(within(second).getByRole('button', { name: /Revoke/ }))
    await userEvent.click(
      within(await screen.findByRole('alert')).getByRole('button', { name: 'Revoke link' }),
    )
    await expect(args.onRevoke).toHaveBeenCalledWith('s2')
  },
}

export const NoLinks: StoryObj<typeof LinksPage> = {
  render: (args) => <LinksPage {...args} />,
  args: { links: [], onRevoke: fn<(id: string) => void>() },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('You have not created any public link.')).toBeVisible()
  },
}

export const Public: StoryObj<typeof PublicDocument> = {
  name: 'AC-A-16-1 AC-B-24-3 a link shows the title and the content as written, colour and merged cells kept, with no control',
  render: (args) => (
    <PublicDocument {...args}>
      <DrawnDocument content={sharedContent} drawing={shareDrawing('q3V9x7LmT2cR')} />
    </PublicDocument>
  ),
  args: { title: 'Onboarding checklist', empty: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Onboarding checklist',
    )
    await expect(canvas.getByText('Shared with you to read, without signing in')).toBeVisible()
    await expect(canvas.getByText('first day').getAttribute('style')).toContain(
      'color: var(--hue-red-ink)',
    )
    await expect(canvas.getByRole('columnheader', { name: 'Who' })).toHaveAttribute('colspan', '2')
    await expect(canvas.queryByRole('button')).toBeNull()
    await expect(canvas.queryByRole('navigation')).toBeNull()
  },
}

export const Gone: StoryObj<typeof ShareGone> = {
  name: 'AC-A-17-1 a revoked link says the share no longer exists',
  render: () => <ShareGone />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: 'This link no longer works' })).toBeVisible()
    await expect(
      canvas.getByText('The share was revoked, or the document was deleted.'),
    ).toBeVisible()
  },
}
