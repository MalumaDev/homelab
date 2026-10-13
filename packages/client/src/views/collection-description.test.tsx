import type { DocumentContent } from '@homelab/contract/document-content'
import { describe, expect, test } from 'vitest'
import { userEvent } from 'vitest/browser'
import { accessibilityViolations, show } from '../test/render.tsx'
import { CollectionDescription } from './collection-description.tsx'

const described: DocumentContent = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'How we work' }] },
    {
      type: 'bulletList',
      content: [
        {
          type: 'listItem',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Write it down' }] }],
        },
      ],
    },
  ],
}

// A collection's description at the top of its page (FR-B-19).
describe('the collection’s description', () => {
  test('AC-B-19-1 none: nothing shown to a reader, and an administrator is offered to add one', async () => {
    const reader = await show(<CollectionDescription content={null} />)
    expect(reader.container.textContent).toBe('')
    await reader.unmount()
    const admin = await show(<CollectionDescription content={null} onSave={() => undefined} />)
    await expect.element(admin.getByRole('button', { name: 'Add a description' })).toBeVisible()
    expect(await accessibilityViolations()).toEqual([])
  })

  test('AC-B-19-1 written: shown formatted to every reader, a writer offered nothing to change', async () => {
    const screen = await show(<CollectionDescription content={described} />)
    await expect
      .element(screen.getByRole('heading', { level: 2, name: 'How we work' }))
      .toBeVisible()
    await expect.element(screen.getByRole('listitem')).toHaveTextContent('Write it down')
    expect(screen.container.querySelector('button')).toBeNull()
    expect(await accessibilityViolations()).toEqual([])
  })

  test('an administrator changes it in the editor and saves it', async () => {
    const saved: unknown[] = []
    const screen = await show(
      <CollectionDescription
        content={described}
        onSave={(content) => {
          saved.push(content)
        }}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Edit description' }))
    const text = screen.getByRole('textbox', { name: 'Description' })
    await expect.element(text).toBeVisible()
    await userEvent.click(text.getByText('Write it down'))
    await userEvent.keyboard('{End} today')
    await userEvent.click(screen.getByRole('button', { name: 'Save description' }))
    expect(JSON.stringify(saved)).toContain('Write it down today')
  })
})
