import { describe, expect, test } from 'vitest'
import { userEvent } from 'vitest/browser'
import { accessibilityViolations, show } from '../test/render.tsx'
import { DocumentPage, Documents, NewDocument } from './documents.tsx'

describe('the documents of a collection', () => {
  test('empty', async () => {
    const screen = await show(<Documents name="Notes" documents={[]} />)
    await expect.element(screen.getByRole('heading', { name: 'Notes' })).toBeVisible()
    await expect.element(screen.getByText('This collection has no documents yet.')).toBeVisible()
    expect(await accessibilityViolations()).toEqual([])
  })

  test('with documents, each a link', async () => {
    const screen = await show(
      <Documents
        name="Notes"
        documents={[{ id: 'd1', title: 'Plan', hasChildren: false, editable: true, icon: null }]}
      />,
    )
    await expect
      .element(screen.getByRole('link', { name: 'Plan' }))
      .toHaveAttribute('href', '/documents/d1')
    expect(await accessibilityViolations()).toEqual([])
  })

  test('a new document needs a title', async () => {
    const sent: unknown[] = []
    const screen = await show(
      <NewDocument
        onCreate={(document) => {
          sent.push(document)
        }}
      />,
    )
    await userEvent.fill(screen.getByLabelText('Title'), 'Plan')
    await userEvent.click(screen.getByRole('button', { name: 'Create document' }))
    expect(sent).toEqual([{ title: 'Plan' }])
    expect(await accessibilityViolations()).toEqual([])
  })

  test('AC-B-11-2 a new document starts from a template, its title the template’s when none is given', async () => {
    const sent: unknown[] = []
    const screen = await show(
      <NewDocument
        templates={[{ id: 't1', title: 'Weekly report', icon: null }]}
        onCreate={(document) => {
          sent.push(document)
        }}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: /Start from/ }))
    await userEvent.click(screen.getByRole('option', { name: 'Weekly report' }))
    await userEvent.click(screen.getByRole('button', { name: 'Create document' }))
    expect(sent).toEqual([{ templateId: 't1' }])
    expect(await accessibilityViolations()).toEqual([])
  })

  test('AC-B-18-1 near the limit the title field says how many characters are left', async () => {
    const screen = await show(<NewDocument onCreate={() => undefined} />)
    await userEvent.fill(screen.getByLabelText('Title'), 'x'.repeat(80))
    expect(screen.getByText(/characters? left/).query()).toBeNull()
    await userEvent.fill(screen.getByLabelText('Title'), 'x'.repeat(85))
    await expect.element(screen.getByText('15 characters left')).toBeVisible()
    expect(await accessibilityViolations()).toEqual([])
  })

  test('AC-B-18-1 an empty title is refused without the limit, one of 101 with it; one of 100 is sent', async () => {
    const sent: unknown[] = []
    const screen = await show(
      <NewDocument
        onCreate={(document) => {
          sent.push(document)
        }}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Create document' }))
    expect(screen.getByText('At most 100 characters.').query()).toBeNull()
    expect(sent).toEqual([])
    await userEvent.fill(screen.getByLabelText('Title'), 'x'.repeat(101))
    await userEvent.click(screen.getByRole('button', { name: 'Create document' }))
    await expect.element(screen.getByText('At most 100 characters.')).toBeVisible()
    expect(sent).toEqual([])
    await userEvent.fill(screen.getByLabelText('Title'), 'x'.repeat(100))
    expect(screen.getByText('At most 100 characters.').query()).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Create document' }))
    await expect.poll(() => sent).toEqual([{ title: 'x'.repeat(100) }])
  })

  test('a document shows its title, and says when it is empty', async () => {
    const screen = await show(
      <DocumentPage
        document={{
          id: 'd1',
          collectionId: 'c1',
          title: 'Plan',
          body: '',
          createdAt: '2026-10-07T08:00:00.000Z',
          ancestors: [],
          editable: false,
          status: 'active',
          ownStatus: 'active',
          tags: [],
          icon: null,
          cover: null,
          template: false,
          git: false,
          lock: null,
        }}
      />,
    )
    await expect.element(screen.getByRole('heading', { name: 'Plan' })).toBeVisible()
    await expect.element(screen.getByText('This document is empty.')).toBeVisible()
    expect(await accessibilityViolations()).toEqual([])
  })

  test('FR-F-07 a document says where it is: its collection, then every document above it', async () => {
    const screen = await show(
      <DocumentPage
        collectionName="Team"
        document={{
          id: 'd3',
          collectionId: 'c1',
          title: 'Setup',
          body: '',
          createdAt: '2026-10-07T08:00:00.000Z',
          ancestors: [
            { id: 'd1', title: 'Guide' },
            { id: 'd2', title: 'Accounts' },
          ],
          editable: false,
          status: 'active',
          ownStatus: 'active',
          tags: [],
          icon: null,
          cover: null,
          template: false,
          git: false,
          lock: null,
        }}
      />,
    )
    const crumbs = screen.getByRole('navigation', { name: 'Breadcrumbs' })
    await expect
      .element(crumbs.getByRole('link', { name: 'Team' }))
      .toHaveAttribute('href', '/collections/c1')
    await expect
      .element(crumbs.getByRole('link', { name: 'Accounts' }))
      .toHaveAttribute('href', '/documents/d2')
    // The document itself is its title, right below: not repeated in the breadcrumbs.
    expect(crumbs.getByText('Setup').query()).toBeNull()
    await expect.element(screen.getByRole('heading', { level: 1, name: 'Setup' })).toBeVisible()
    expect(await accessibilityViolations()).toEqual([])
  })

  test('AC-C-10-2 a document with a cover shows it above its title; an editor may remove it', async () => {
    let removed = false
    const screen = await show(
      <DocumentPage
        document={{
          id: 'd1',
          collectionId: 'c1',
          title: 'Plan',
          body: '',
          createdAt: '2026-10-07T08:00:00.000Z',
          ancestors: [],
          editable: true,
          status: 'active',
          ownStatus: 'active',
          tags: [],
          icon: null,
          cover: 'a-cover',
          template: false,
          git: false,
          lock: null,
        }}
        onRemoveCover={() => {
          removed = true
        }}
      />,
    )
    const cover = screen.container.querySelector('img[src="/api/attachments/a-cover"]')
    expect(cover?.getAttribute('alt')).toBe('')
    await userEvent.click(screen.getByRole('button', { name: 'Remove cover' }))
    expect(removed).toBe(true)
    expect(await accessibilityViolations()).toEqual([])
  })

  test('AC-G-12-1 its administrators rename it; others are not offered to', async () => {
    const reader = await show(<Documents name="Team" yourRole="reader" documents={[]} />)
    expect(reader.getByRole('button', { name: 'Rename' }).elements()).toEqual([])
    let asked = false
    const screen = await show(
      <Documents
        name="Team"
        documents={[]}
        onRename={() => {
          asked = true
        }}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Rename' }))
    expect(asked).toBe(true)
    expect(await accessibilityViolations()).toEqual([])
  })

  test('the collection page says the member’s role', async () => {
    const screen = await show(<Documents name="Team" yourRole="reader" documents={[]} />)
    await expect.element(screen.getByText('Your role: Reader')).toBeVisible()
  })
})
