// S2b in a real browser (docs/plans/s2b-sharing-organising.md), on every browser and size of
// playwright.config.ts, with an accessibility check on every screen (NFR-020).
import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Locator, type Page } from '@playwright/test'

const accessible = async (page: Page): Promise<void> => {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(result.violations.map((violation) => violation.id)).toEqual([])
}

// The personal tree; below 900 px it is in the drawer (task-65).
const personalTree = async (page: Page): Promise<Locator> => {
  if ((page.viewportSize()?.width ?? 1280) < 900) {
    await page.getByRole('button', { name: 'Open navigation' }).click()
  }
  return page.getByRole('treegrid', { name: 'Personal' })
}

const above = async (first: Locator, second: Locator): Promise<boolean> =>
  ((await first.boundingBox())?.y ?? 0) < ((await second.boundingBox())?.y ?? 0)

// ponytail: every project signs in as the same member in parallel, and each drop sends that member's whole
// order; the check compares only this test's two collections, right after its own drop.
test('AC-B-22-2 a collection moves when dragged by its handle, and not when dragged by its row', async ({
  page,
}, testInfo) => {
  const stamp = `${testInfo.project.name} ${testInfo.repeatEachIndex} ${Date.now()}`
  const first = `Drag A ${stamp}`
  const second = `Drag B ${stamp}`
  await page.goto('/')
  await page.getByRole('button', { name: 'Grace Example' }).click()
  for (const name of [first, second]) {
    await page.getByLabel('Name').fill(name)
    await page.getByRole('button', { name: 'Create collection' }).click()
    await expect(page.getByRole('link', { name })).toBeVisible()
  }
  const tree = await personalTree(page)
  const rowOf = (name: string) => tree.getByRole('row', { name })
  await expect.poll(async () => above(rowOf(first), rowOf(second))).toBe(true)

  // Pressed on its title and dragged, the row stays where it is.
  await rowOf(second)
    .getByText(second)
    .dragTo(rowOf(first), { targetPosition: { x: 40, y: 2 } })
  await expect.poll(async () => above(rowOf(first), rowOf(second))).toBe(true)

  // Dragged by its handle above the other, it moves there, and stays after a reload.
  await rowOf(second).hover()
  // The grip the mouse drags by is not for assistive technology; it is found by its mark.
  await rowOf(second)
    .locator('[data-drag-handle]')
    .dragTo(rowOf(first), { targetPosition: { x: 40, y: 2 } })
  await expect.poll(async () => above(rowOf(second), rowOf(first))).toBe(true)
  await accessible(page)
  await page.reload()
  const again = await personalTree(page)
  await expect
    .poll(async () =>
      above(again.getByRole('row', { name: second }), again.getByRole('row', { name: first })),
    )
    .toBe(true)
})
