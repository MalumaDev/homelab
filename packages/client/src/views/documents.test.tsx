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
    const screen = await show(<Documents name="Notes" documents={[{ id: 'd1', title: 'Plan' }]} />)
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

  test('a document shows its title, and says when it is empty', async () => {
    const screen = await show(
      <DocumentPage
        document={{
          id: 'd1',
          collectionId: 'c1',
          title: 'Plan',
          body: '',
          createdAt: '2026-10-07T08:00:00.000Z',
        }}
      />,
    )
    await expect.element(screen.getByRole('heading', { name: 'Plan' })).toBeVisible()
    await expect.element(screen.getByText('This document is empty.')).toBeVisible()
    expect(await accessibilityViolations()).toEqual([])
  })
})
