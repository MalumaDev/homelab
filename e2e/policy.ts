// Every end-to-end test fails on any content security policy violation, reported or enforced, in every browser
// context it opens (decision-22 point 5: a style the policy blocks shows as a broken screen, not an error).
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
      const watch = async (watched: BrowserContext) => {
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
      expect(seen).toEqual([])
    },
    { auto: true },
  ],
})
