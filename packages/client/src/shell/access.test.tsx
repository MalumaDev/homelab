import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, test } from 'vitest'
import { show } from '../test/render.tsx'
import { DocumentActions } from './document-actions.tsx'

const document = {
  id: 'd1',
  collectionId: 'c1',
  title: 'Setup',
  body: '',
  createdAt: '2026-10-08T08:00:00.000Z',
  ancestors: [],
}

describe('a document’s access control', () => {
  test('AC-A-13-1 a member who may only read is offered no permission control', async () => {
    const screen = await show(
      <QueryClientProvider client={new QueryClient()}>
        <DocumentActions
          document={{
            ...document,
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
        />
      </QueryClientProvider>,
    )
    await expect.element(screen.getByRole('button', { name: 'More actions' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Share' }).query()).toBeNull()
  })

  test('a member who may edit is offered the document’s permissions', async () => {
    const screen = await show(
      <QueryClientProvider client={new QueryClient()}>
        <DocumentActions
          document={{
            ...document,
            editable: true,
            status: 'active',
            ownStatus: 'active',
            tags: [],
            icon: null,
            cover: null,
            template: false,
            git: false,
            lock: null,
          }}
        />
      </QueryClientProvider>,
    )
    await screen.getByRole('button', { name: 'Share' }).click()
    await expect.element(screen.getByRole('menuitem', { name: 'Permissions…' })).toBeVisible()
  })
})
