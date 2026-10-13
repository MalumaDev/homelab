// A collection's description (FR-B-19); each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import type { DocumentContent } from '@homelab/contract/document-content'
import { CollectionDescription } from './collection-description.tsx'

const meta = {
  component: CollectionDescription,
  args: {
    content: {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: 'How we work' }],
        },
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Write it down' }] }],
            },
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Ask early' }] }],
            },
          ],
        },
      ],
    },
  },
} satisfies Meta<typeof CollectionDescription>
export default meta
type Story = StoryObj<typeof meta>

export const ForAReader: Story = {
  name: 'AC-B-19-1 shown formatted, with nothing to change',
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: 'How we work' })).toBeVisible()
    await expect(canvas.queryByRole('button')).toBeNull()
  },
}

export const ForAnAdministrator: Story = {
  args: { onSave: fn<(content: Readonly<DocumentContent>) => void>() },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Edit description' })).toBeVisible()
  },
}

export const NoneYet: Story = {
  name: 'AC-B-19-1 none yet: an administrator is offered to add one',
  args: { content: null, onSave: fn<(content: Readonly<DocumentContent>) => void>() },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Add a description' })).toBeVisible()
  },
}
