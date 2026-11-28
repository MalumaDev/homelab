import { useState } from 'react'
import { describe, expect, test } from 'vitest'
import { userEvent } from 'vitest/browser'
import { ApiError } from '../api/api.ts'
import { accessibilityViolations, show } from '../test/render.tsx'
import { NewCollection } from './new-collection.tsx'

describe('the new collection form', () => {
  test('AC-B-16-1 a member creates a personal collection, told it is private within the system only', async () => {
    const sent: unknown[] = []
    const screen = await show(
      <NewCollection
        isAdmin={false}
        onCreate={(collection) => {
          sent.push(collection)
        }}
      />,
    )
    await expect
      .element(screen.getByText(/private within the system, not from whoever runs the server/))
      .toBeVisible()
    await expect.element(screen.getByRole('radio')).not.toBeInTheDocument()
    await userEvent.fill(screen.getByLabelText('Name'), 'Notes')
    await userEvent.click(screen.getByRole('button', { name: 'Create collection' }))
    expect(sent).toEqual([{ name: 'Notes', kind: 'personal' }])
    expect(await accessibilityViolations()).toEqual([])
  })

  test('an administrator may choose a shared collection, which carries no privacy notice', async () => {
    const sent: unknown[] = []
    const screen = await show(
      <NewCollection
        isAdmin
        onCreate={(collection) => {
          sent.push(collection)
        }}
      />,
    )
    await userEvent.click(screen.getByText('Shared'))
    await expect.element(screen.getByText(/private within the system/)).not.toBeInTheDocument()
    await userEvent.fill(screen.getByLabelText('Name'), 'Team')
    await userEvent.click(screen.getByRole('button', { name: 'Create collection' }))
    expect(sent).toEqual([{ name: 'Team', kind: 'shared' }])
    expect(await accessibilityViolations()).toEqual([])
  })

  test('AC-B-01-1 an administrator makes a shared collection in git, told what that means', async () => {
    const sent: unknown[] = []
    const screen = await show(
      <NewCollection
        isAdmin
        onCreate={(collection) => {
          sent.push(collection)
        }}
      />,
    )
    await expect
      .element(screen.getByRole('radiogroup', { name: 'Storage' }))
      .not.toBeInTheDocument()
    await userEvent.click(screen.getByText('Shared'))
    await userEvent.click(screen.getByText('Git repository'))
    await expect.element(screen.getByText(/every version is a commit/)).toBeVisible()
    await userEvent.fill(screen.getByLabelText('Name'), 'Runbooks')
    await userEvent.click(screen.getByRole('button', { name: 'Create collection' }))
    expect(sent).toEqual([{ name: 'Runbooks', kind: 'shared', storage: 'git' }])
    expect(await accessibilityViolations()).toEqual([])
  })

  test('an error from the server is shown with its request ID', async () => {
    const error = new ApiError(400, {
      code: 'bad_request',
      violations: [{ path: 'body/name', code: 'too_small' }],
      requestId: 'req-42',
    })
    const screen = await show(
      <NewCollection isAdmin={false} onCreate={() => undefined} error={error} />,
    )
    await expect.element(screen.getByRole('alert')).toBeVisible()
    await expect.element(screen.getByText(/req-42/)).toBeVisible()
    expect(await accessibilityViolations()).toEqual([])
  })

  test('AC-B-01-1 an administrator creates a shared collection with its roles', async () => {
    const sent: unknown[] = []
    const Harness = () => {
      const [query, setQuery] = useState('')
      return (
        <NewCollection
          isAdmin
          search={{
            query,
            onQueryChange: setQuery,
            found: query === '' ? [] : [{ kind: 'group', name: 'staff' }],
          }}
          onCreate={(collection) => {
            sent.push(collection)
          }}
        />
      )
    }
    const screen = await show(<Harness />)
    await userEvent.fill(screen.getByLabelText('Name'), 'Handbook')
    await userEvent.click(screen.getByText('Shared'))
    await userEvent.type(screen.getByRole('combobox', { name: 'Add people or groups' }), 'sta')
    await userEvent.click(screen.getByRole('option', { name: /staff/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Create collection' }))
    expect(sent).toEqual([
      {
        name: 'Handbook',
        kind: 'shared',
        roles: [{ right: 'read', subject: { kind: 'group', name: 'staff' } }],
      },
    ])
    expect(await accessibilityViolations()).toEqual([])
  })

  test('AC-G-23-2 alone in the desktop app: no kind to choose and no one to give access to; made as git collections are', async () => {
    const sent: unknown[] = []
    const screen = await show(
      <NewCollection
        isAdmin
        local
        search={{ query: '', onQueryChange: () => undefined, found: [] }}
        onCreate={(collection) => {
          sent.push(collection)
        }}
      />,
    )
    await expect.element(screen.getByRole('radio', { name: 'Personal' })).not.toBeInTheDocument()
    await expect.element(screen.getByText('Who has access')).not.toBeInTheDocument()
    await userEvent.fill(screen.getByLabelText('Name'), 'Notes')
    await userEvent.click(screen.getByRole('button', { name: 'Create collection' }))
    expect(sent).toEqual([{ name: 'Notes', kind: 'shared' }])
    expect(await accessibilityViolations()).toEqual([])
  })

  test('AC-G-25-1 a git collection with no git on the computer: told git is needed and where to get it', async () => {
    const screen = await show(
      <NewCollection isAdmin local git="missing" onCreate={() => undefined} />,
    )
    await userEvent.click(screen.getByText('Git repository'))
    await expect.element(screen.getByText(/needs git, and this computer has none/)).toBeVisible()
    await expect
      .element(screen.getByRole('link', { name: 'git-scm.com' }))
      .toHaveAttribute('href', 'https://git-scm.com/downloads')
    expect(await accessibilityViolations()).toEqual([])
  })

  test('AC-G-25-1 a git collection with a git not fixed: told to update it', async () => {
    const screen = await show(
      <NewCollection isAdmin local git="outdated" onCreate={() => undefined} />,
    )
    await userEvent.click(screen.getByText('Git repository'))
    await expect.element(screen.getByText(/too old: it has known flaws/)).toBeVisible()
  })

  test('its field, choices and button look as the other forms do: a bordered field, a filled button, room between them', async () => {
    const screen = await show(<NewCollection isAdmin onCreate={() => undefined} />)
    const field = screen.getByLabelText('Name').element()
    const button = screen.getByRole('button', { name: 'Create collection' }).element()
    expect(getComputedStyle(field).borderStyle).not.toBe('none')
    expect(getComputedStyle(field).borderTopWidth).not.toBe('0px')
    expect(getComputedStyle(button).backgroundColor).not.toBe('rgba(0, 0, 0, 0)')
    const form = button.closest('form')
    expect(form === null ? '' : getComputedStyle(form).rowGap).not.toBe('normal')
    expect(await accessibilityViolations()).toEqual([])
  })
})
