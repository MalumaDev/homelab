// The sidebar tree in the states of the agreed prototype; each story is also a test, with axe
// (decision-18). Its keyboard path is the prototype's (frontend.md §6).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { RouterProvider, type Key } from 'react-aria-components'
import { expect, fn, screen, userEvent, waitFor } from 'storybook/test'
import { SidebarTree, type TreeAction, type TreeNode } from './sidebar-tree.tsx'

const writer = { add: true, rename: true, move: true }
const reader = { add: false, rename: false, move: false }

const doc = (id: string, title: string, may = writer, hasChildren = false): TreeNode => ({
  id,
  title,
  kind: 'document',
  href: `/documents/${id}`,
  hasChildren,
  may,
})

const long =
  'Onboarding checklist for new members of the platform team, with every account they need'

const children: Readonly<Record<string, readonly TreeNode[]>> = {
  team: [doc('guide', 'Guide', writer, true), doc('long', long)],
  guide: [doc('setup', 'Setup')],
}

const Harness = ({
  may,
  onAction,
  onNavigate,
}: {
  readonly may: TreeNode['may']
  readonly onAction: (node: TreeNode, action: TreeAction) => void
  readonly onNavigate: (to: string) => void
}) => {
  const [expanded, setExpanded] = useState<ReadonlySet<Key>>(new Set())
  const team: TreeNode = {
    id: 'team',
    title: 'Team',
    kind: 'collection',
    href: '/collections/team',
    hasChildren: true,
    may: { add: may.add, rename: may.rename, move: true },
  }
  return (
    <RouterProvider navigate={onNavigate}>
      <nav className="w-64">
        <SidebarTree
          label="Shared"
          nodes={[team]}
          childrenOf={(id) =>
            (children[id] ?? []).map((node) => ({
              ...node,
              may: node.may === writer ? may : node.may,
            }))
          }
          expanded={expanded}
          onExpandedChange={setExpanded}
          current="setup"
          onAction={onAction}
        />
      </nav>
    </RouterProvider>
  )
}

const meta = {
  component: Harness,
  args: {
    may: writer,
    onAction: fn<(node: TreeNode, action: TreeAction) => void>(),
    onNavigate: fn<(to: string) => void>(),
  },
} satisfies Meta<typeof Harness>
export default meta
type Story = StoryObj<typeof meta>

export const Closed: Story = {}

export const KeyboardPath: Story = {
  name: 'the prototype’s keyboard path: arrows, Right opens, Left closes, Enter opens, Shift+F10 menu',
  play: async ({ args, canvas }) => {
    await userEvent.tab()
    const team = canvas.getByRole('row', { name: /Team/ })
    await expect(team).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(team).toHaveAttribute('aria-expanded', 'true')
    await userEvent.keyboard('{ArrowDown}')
    const guide = canvas.getByRole('row', { name: /Guide/ })
    await expect(guide).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await userEvent.keyboard('{ArrowDown}')
    await expect(canvas.getByRole('row', { name: /Setup/ })).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(guide).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(guide).toHaveAttribute('aria-expanded', 'false')
    await userEvent.keyboard('{Shift>}{F10}{/Shift}')
    const rename = await screen.findByRole('menuitem', { name: 'Rename' })
    await expect(rename).toBeVisible()
    await userEvent.keyboard('{Escape}')
    await waitFor(async () => expect(screen.queryByRole('menu')).toBeNull())
    await userEvent.keyboard('{Enter}')
    await expect(args.onNavigate).toHaveBeenCalledWith('/documents/guide', undefined)
  },
}

export const Menu: Story = {
  name: 'the item menu offers what an editor may do, and says which',
  play: async ({ args, canvas }) => {
    await userEvent.tab()
    await userEvent.keyboard('{ArrowRight}{ArrowDown}')
    await userEvent.keyboard('{Shift>}{F10}{/Shift}')
    const items = await screen.findAllByRole('menuitem')
    await expect(items.map((item) => item.textContent)).toEqual([
      'New document inside',
      'Rename',
      'Move up',
      'Move down',
    ])
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Move down' }))
    await expect(args.onAction).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'guide' }),
      'down',
    )
    await expect(canvas.getByRole('row', { name: /Guide/ })).toBeVisible()
  },
}

export const ReadOnly: Story = {
  name: 'AC-A-13-1 a reader is offered no action',
  args: { may: reader },
  play: async ({ canvas }) => {
    await userEvent.tab()
    await userEvent.keyboard('{ArrowRight}{ArrowDown}')
    await userEvent.keyboard('{Shift>}{F10}{/Shift}')
    await expect(screen.queryByRole('menu')).toBeNull()
    await expect(canvas.queryByRole('button', { name: 'Actions for Guide' })).toBeNull()
  },
}

export const ReaderOrdersCollections: Story = {
  name: 'AC-B-22-1 a reader may still order their own collections, and nothing more',
  args: { may: reader },
  play: async ({ args }) => {
    await userEvent.tab()
    await userEvent.keyboard('{Shift>}{F10}{/Shift}')
    const menu = await screen.findByRole('menu')
    await expect(
      [...menu.querySelectorAll('[role="menuitem"]')].map((item) => item.textContent),
    ).toEqual(['Move up', 'Move down'])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Move down' }))
    await expect(args.onAction).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'team' }),
      'down',
    )
  },
}

export const LongTitle: Story = {
  name: 'AC-F-11-1 a long title is cut, scrolls when focused, and is read whole',
  play: async ({ canvas }) => {
    await userEvent.tab()
    await userEvent.keyboard('{ArrowRight}{ArrowDown}{ArrowDown}')
    const row = canvas.getByRole('row', { name: new RegExp(long.slice(0, 20)) })
    await expect(row).toHaveFocus()
    const title = canvas.getByText(long)
    await expect(title).toHaveClass('tree-title')
    await waitFor(async () => expect(title).toHaveAttribute('data-scrolling'))
  },
}

export const WrappedTitles: Story = {
  name: 'AC-F-11-2 with wrapped titles chosen, a long title wraps',
  beforeEach: () => {
    document.documentElement.dataset['titles'] = 'wrap'
    return () => {
      delete document.documentElement.dataset['titles']
    }
  },
  play: async ({ canvas }) => {
    await userEvent.tab()
    await userEvent.keyboard('{ArrowRight}')
    const title = canvas.getByText(long)
    await expect(getComputedStyle(title).whiteSpace).toBe('normal')
  },
}

const Lazy = ({ onNavigate }: { readonly onNavigate: (to: string) => void }) => {
  const [expanded, setExpanded] = useState<ReadonlySet<Key>>(new Set())
  const loaded = new Set([...expanded].map(String))
  const team: TreeNode = {
    id: 'team',
    title: 'Team',
    kind: 'collection',
    href: '/collections/team',
    hasChildren: true,
    may: reader,
  }
  return (
    <RouterProvider navigate={onNavigate}>
      <nav className="w-64">
        <SidebarTree
          label="Shared"
          nodes={[team]}
          // Children arrive only once their parent is opened, as the server sends them.
          childrenOf={(id) => (loaded.has(id) ? children[id] : undefined)}
          expanded={expanded}
          onExpandedChange={setExpanded}
          onAction={() => undefined}
        />
      </nav>
    </RouterProvider>
  )
}

export const LoadedWhenOpened: StoryObj<typeof Lazy> = {
  name: 'a collection whose documents load when it is opened opens by keyboard',
  render: (args) => <Lazy {...args} />,
  args: { onNavigate: fn<(to: string) => void>() },
  play: async ({ canvas }) => {
    await userEvent.tab()
    const team = canvas.getByRole('row', { name: /Team/ })
    await expect(team).toHaveAttribute('aria-expanded', 'false')
    await userEvent.keyboard('{ArrowRight}')
    await expect(team).toHaveAttribute('aria-expanded', 'true')
    await expect(await canvas.findByRole('row', { name: /Guide/ })).toBeVisible()
  },
}
