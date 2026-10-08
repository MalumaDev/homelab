// The sidebar beside the page and, at phone width, as a drawer (task-65); each story is also a test, with
// axe (decision-18). The keyboard path is the prototype's (frontend.md §6).
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, screen, userEvent, waitFor } from 'storybook/test'
import { MenuButton, NavDrawer } from './nav-drawer.tsx'

const Harness = ({ narrow }: { readonly narrow: boolean }) => {
  const [open, setOpen] = useState(false)
  return (
    <>
      <header className="flex items-center gap-2 border-b border-line px-4 py-2">
        {narrow ? (
          <MenuButton
            open={open}
            onOpen={() => {
              setOpen(true)
            }}
          />
        ) : null}
        <span className="font-display text-xl">Knowledge base</span>
      </header>
      <NavDrawer narrow={narrow} open={open} onOpenChange={setOpen} label="Collections">
        <a href="#runbooks">Runbooks</a>
      </NavDrawer>
    </>
  )
}

const meta = {
  component: Harness,
  args: { narrow: true },
} satisfies Meta<typeof Harness>
export default meta
type Story = StoryObj<typeof meta>

export const Wide: Story = {
  args: { narrow: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('navigation', { name: 'Collections' })).toBeVisible()
    await expect(canvas.queryByRole('button', { name: 'Open navigation' })).toBeNull()
  },
}

export const NarrowClosed: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('navigation', { name: 'Collections' })).toBeNull()
    const menu = canvas.getByRole('button', { name: 'Open navigation' })
    await expect(menu).toHaveAttribute('aria-expanded', 'false')
  },
}

export const NarrowOpen: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Open navigation' }))
    await expect(await screen.findByRole('navigation', { name: 'Collections' })).toBeVisible()
    await expect(screen.getByRole('link', { name: 'Runbooks' })).toBeVisible()
  },
}

export const KeyboardOpenAndEscape: Story = {
  name: 'The drawer keeps focus inside, Escape closes it and focus returns to the menu button',
  play: async ({ canvas }) => {
    const menu = canvas.getByRole('button', { name: 'Open navigation' })
    menu.focus()
    await userEvent.keyboard('{Enter}')
    const close = await screen.findByRole('button', { name: 'Close navigation' })
    await waitFor(async () => expect(document.activeElement).not.toBe(menu))
    await userEvent.tab()
    await userEvent.tab()
    // Two tabs from the first control go round inside the drawer, never back to the page.
    await expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true)
    await userEvent.keyboard('{Escape}')
    await waitFor(async () => expect(close).not.toBeInTheDocument())
    await waitFor(async () => expect(document.activeElement).toBe(menu))
    await expect(menu).toHaveAttribute('aria-expanded', 'false')
  },
}

export const InItalian: Story = {
  globals: { language: 'it' },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Apri la navigazione' }))
    await expect(await screen.findByRole('button', { name: 'Chiudi la navigazione' })).toBeVisible()
  },
}
