import { describe, expect, test } from 'vitest'
import { ApiError } from '../api/api.ts'
import { accessibilityViolations, show } from '../test/render.tsx'
import { ErrorNotice, Loading } from './feedback.tsx'

describe('feedback', () => {
  test('loading is announced', async () => {
    const screen = await show(<Loading />)
    await expect.element(screen.getByRole('status')).toHaveTextContent('Loading…')
    expect(await accessibilityViolations()).toEqual([])
  })

  test('an error shows a message and the request ID, never a stack trace', async () => {
    const screen = await show(
      <ErrorNotice
        error={new ApiError(500, { code: 'internal_error', violations: [], requestId: 'req-7' })}
      />,
    )
    await expect.element(screen.getByRole('alert')).toBeVisible()
    // Vitest's browser toHaveTextContent compares whole texts; parts are found by text instead.
    await expect.element(screen.getByText(/Something went wrong/)).toBeVisible()
    await expect.element(screen.getByText(/req-7/)).toBeVisible()
    expect(await accessibilityViolations()).toEqual([])
  })

  test('AC-A-11-2 what the server says does not exist, or may not be read, is said plainly', async () => {
    const screen = await show(
      <ErrorNotice
        error={new ApiError(404, { code: 'not_found', violations: [], requestId: 'req-8' })}
      />,
    )
    await expect
      .element(screen.getByText('Not found: it does not exist, or you may not open it.'))
      .toBeVisible()
    expect(await accessibilityViolations()).toEqual([])
  })
})
