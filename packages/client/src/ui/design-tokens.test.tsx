import { describe, expect, test } from 'vitest'
import { TitleDialog } from '../shell/title-dialog.tsx'
import { show } from '../test/render.tsx'

// The agreed prototype's values (decision-17, docs/design/shell.css), as the browser computes them.
describe('the design tokens in use', () => {
  test('a page title is set in the display weight at the title size', async () => {
    const screen = await show(<h1>Runbooks</h1>)
    const style = getComputedStyle(screen.getByRole('heading').element())
    expect(style.fontSize).toBe('30px')
    expect(style.fontWeight).toBe('600')
  })

  test('a modal dialog floats on the dialog shadow', async () => {
    const screen = await show(
      <TitleDialog
        heading="Rename"
        action="Rename"
        isOpen
        onClose={() => {}}
        onSubmit={() => {}}
      />,
    )
    const modal = screen.getByRole('dialog').element().parentElement
    expect(modal && getComputedStyle(modal).boxShadow).toContain('0px 12px 32px')
  })
})
