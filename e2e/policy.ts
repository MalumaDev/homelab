// Every end-to-end test fails on any content security policy violation, reported or enforced, in every browser
// context it opens (decision-22 point 5: a style the policy blocks shows as a broken screen, not an error); every
// context it opens is closed with it.
import { test as base, expect, type BrowserContext } from '@playwright/test'

declare global {
  interface Window {
    policyViolation?: (text: string) => Promise<void>
  }
}

export const test = base.extend<{ readonly watch: (context: BrowserContext) => Promise<void> }>({
  watch: [
    async ({ context }, provide) => {
      const seen: string[] = []
      const opened: BrowserContext[] = []
      const watch = async (watched: BrowserContext) => {
        if (watched !== context) opened.push(watched)
        await watched.exposeFunction('policyViolation', (text: string) => {
          seen.push(text)
        })
        await watched.addInitScript(() => {
          document.addEventListener('securitypolicyviolation', (event) => {
            void window.policyViolation?.(
              `${event.effectiveDirective} ${event.blockedURI} ${event.sourceFile}:${String(event.lineNumber)}`,
            )
          })
        })
      }
      await watch(context)
      await provide(watch)
      // Each context a test opened closed with it: left open, its pages kept editing in real time and the worker's
      // browser slowed test after test, WebKit's past the tests' time (task-113).
      for (const each of opened) await each.close()
      expect(seen).toEqual([])
    },
    { auto: true },
  ],
})
