import { describe, expect, test } from 'vitest'
import { userEvent } from 'vitest/browser'
import { accessibilityViolations, show } from '../test/render.tsx'
import { ReloadPrompt } from './reload-prompt.tsx'

describe('the reload prompt', () => {
  test('AC-NFR-044-1 a page older than the server asks the member to reload', async () => {
    let reloaded = false
    const screen = await show(
      <ReloadPrompt
        stale
        onReload={() => {
          reloaded = true
        }}
      />,
    )
    await expect.element(screen.getByText(/A new version is available/)).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }))
    expect(reloaded).toBe(true)
    expect(await accessibilityViolations()).toEqual([])
  })

  test('nothing shows while the page and the server are of one release', async () => {
    const screen = await show(<ReloadPrompt stale={false} onReload={() => undefined} />)
    await expect.element(screen.getByRole('alert')).not.toBeInTheDocument()
  })
})
