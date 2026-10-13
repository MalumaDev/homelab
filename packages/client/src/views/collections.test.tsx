import { describe, expect, test } from 'vitest'
import { accessibilityViolations, show } from '../test/render.tsx'
import { Collections } from './collections.tsx'

describe('the collections view', () => {
  test('empty', async () => {
    const screen = await show(<Collections collections={[]} />)
    await expect.element(screen.getByText('You have no collections yet.')).toBeVisible()
    expect(await accessibilityViolations()).toEqual([])
  })

  test('with collections, each a link that says whether it is personal or shared', async () => {
    const screen = await show(
      <Collections
        collections={[
          {
            id: 'c1',
            name: 'Notes',
            kind: 'personal',
            storage: 'database',
            role: 'owner',
            icon: null,
          },
          {
            id: 'c2',
            name: 'Team',
            kind: 'shared',
            storage: 'database',
            role: 'owner',
            icon: null,
          },
        ]}
      />,
    )
    await expect
      .element(screen.getByRole('link', { name: /Notes/ }))
      .toHaveAttribute('href', '/collections/c1')
    await expect.element(screen.getByRole('link', { name: /Team/ })).toBeVisible()
    await expect.element(screen.getByText('Personal')).toBeVisible()
    await expect.element(screen.getByText('Shared')).toBeVisible()
    expect(await accessibilityViolations()).toEqual([])
  })

  test('AC-G-13-1 in Italian, every text is Italian', async () => {
    const screen = await show(<Collections collections={[]} />, 'it')
    await expect.element(screen.getByText('Non hai ancora collezioni.')).toBeVisible()
  })

  test('AC-B-01-1 a git collection is marked as such', async () => {
    const screen = await show(
      <Collections
        collections={[
          {
            id: 'c-1',
            name: 'Runbooks',
            kind: 'shared',
            storage: 'git',
            role: 'admin',
            icon: null,
          },
        ]}
      />,
    )
    await expect.element(screen.getByText('Git')).toBeVisible()
    expect(await accessibilityViolations()).toEqual([])
  })
})
