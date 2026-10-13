// A collection's templates and a template's page (FR-B-11, FR-B-12); each story is also a test, with axe
// (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, within } from 'storybook/test'
import { TemplateNotice, Templates } from './templates.tsx'

const meta = {
  component: Templates,
  args: {
    templates: [
      { id: 't1', title: 'Weekly report', icon: { kind: 'symbol', name: 'file-text', hue: null } },
      { id: 't2', title: 'Meeting notes', icon: null },
    ],
    onCreate: fn<(title: string) => void>(),
  },
} satisfies Meta<typeof Templates>
export default meta
type Story = StoryObj<typeof meta>

export const ForAnEditor: Story = {
  name: 'AC-B-11-3 the templates are listed apart, each opened like a document; an editor makes one',
  play: async ({ args, canvas }) => {
    const list = canvas.getByRole('region', { name: 'Templates' })
    await expect(within(list).getByRole('link', { name: 'Weekly report' })).toHaveAttribute(
      'href',
      '/documents/t1',
    )
    await userEvent.type(canvas.getByRole('textbox', { name: 'New template' }), 'Runbook')
    await userEvent.click(canvas.getByRole('button', { name: 'Create template' }))
    await expect(args.onCreate).toHaveBeenCalledWith('Runbook')
  },
}

export const ForAReader: Story = {
  name: 'AC-B-12-1 a reader sees the templates and is offered nothing to make',
  // Offered nothing to make: no onCreate.
  render: (args) => <Templates templates={args.templates} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Meeting notes' })).toBeVisible()
    await expect(canvas.queryByRole('textbox', { name: 'New template' })).toBeNull()
  },
}

export const Empty: Story = {
  args: { templates: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/No templates yet/)).toBeVisible()
  },
}

export const Notice: StoryObj<typeof TemplateNotice> = {
  name: 'A template’s page says what it is; deleting it is asked first',
  render: (args) => <TemplateNotice {...args} />,
  args: { title: 'Weekly report', onDelete: fn<() => void>() },
  play: async ({ args, canvas }) => {
    await expect(canvas.getByText(/A template: new documents/)).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Delete template' }))
    const asked = await screen.findByRole('alertdialog', {
      name: 'Delete the template Weekly report?',
    })
    await userEvent.click(within(asked).getByRole('button', { name: 'Cancel' }))
    await expect(args.onDelete).not.toHaveBeenCalled()
    await userEvent.click(canvas.getByRole('button', { name: 'Delete template' }))
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete' }),
    )
    await expect(args.onDelete).toHaveBeenCalled()
  },
}
