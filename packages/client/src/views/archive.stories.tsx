// A collection's export and import in each of their states; each story is also a test, with axe (decision-18).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent } from 'storybook/test'
import { ApiError } from '../api/api.ts'
import { ArchiveActions } from './archive.tsx'

const meta = {
  component: ArchiveActions,
  args: {
    exportAddress: '/api/collections/c1/export',
    canImport: true,
    importLimit: 500_000_000,
    importing: false,
    onImport: fn<(archive: File) => void>(),
  },
} satisfies Meta<typeof ArchiveActions>
export default meta
type Story = StoryObj<typeof meta>

// The archive a member picks, put in the hidden file field the button opens.
const choose = async (field: unknown, archive: File) => {
  if (!(field instanceof HTMLInputElement)) throw new Error('no file input')
  await userEvent.upload(field, archive)
}

export const ForAReader: Story = {
  name: 'A reader exports the collection and is offered no import',
  args: { canImport: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Export' })).toHaveAttribute(
      'href',
      '/api/collections/c1/export',
    )
    await expect(canvas.queryByRole('button', { name: 'Import an archive' })).toBeNull()
  },
}

export const Importing: Story = {
  name: 'An editor chooses an archive and it is sent',
  play: async ({ args, canvas, canvasElement }) => {
    await expect(canvas.getByRole('button', { name: 'Import an archive' })).toBeVisible()
    const archive = new File(['zip'], 'team.zip', { type: 'application/zip' })
    await choose(canvasElement.querySelector('input[type=file]'), archive)
    await expect(args.onImport).toHaveBeenCalledWith(archive)
  },
}

export const TooLarge: Story = {
  name: 'AC-B-14-3 an archive larger than the import size is refused before it is sent, naming the limit',
  args: { importLimit: 2_000_000 },
  play: async ({ args, canvas, canvasElement }) => {
    await choose(
      canvasElement.querySelector('input[type=file]'),
      new File([new Uint8Array(3_000_000)], 'big.zip'),
    )
    await expect(args.onImport).not.toHaveBeenCalled()
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'This archive is 3 MB; an import may be at most 2 MB. Split it, or ask an administrator to raise the limit.',
    )
  },
}

export const Reported: Story = {
  name: 'AC-B-14-2 the files skipped are listed, each with why',
  args: {
    result: {
      imported: 2,
      skipped: [
        { path: 'Locked/Inside.md', reason: 'not_editable' },
        { path: 'Open.md', reason: 'name_taken' },
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Documents imported: 2.')).toBeVisible()
    const skipped = canvas.getByRole('list', { name: 'Not imported' })
    await expect(skipped).toHaveTextContent('Locked/Inside.md: you may not edit where it goes')
    await expect(skipped).toHaveTextContent('Open.md: a document of that name is already there')
  },
}

export const TooMany: Story = {
  name: 'Too many imports in a minute are told so',
  args: {
    error: new ApiError(429, {
      status: 429,
      code: 'too_many_requests',
      violations: [],
      requestId: 'r2',
    }),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent(
      'Too many imports from here in the last minute. Try again in a minute.',
    )
  },
}

export const Refused: Story = {
  name: 'An archive refused whole says why, and nothing was imported',
  args: {
    error: new ApiError(400, {
      status: 400,
      code: 'archive_refused',
      violations: [{ path: 'Link.md', code: 'symbolic_link' }],
      requestId: 'r1',
    }),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent(
      'The archive was refused and nothing was imported: Link.md is a symbolic link.',
    )
  },
}
