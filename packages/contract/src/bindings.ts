// A git collection, or a document's subtree, bound to a branch of an external repository (FR-G-01, FR-G-04; interfaces.md, bindings).
import { z } from 'zod'

// An address git reaches over HTTPS or SSH only (decision-28 points 1 and 2): never an option, a file or a local path.
const address = z
  .string()
  .trim()
  .max(2000)
  .regex(/^(?:https:\/\/|ssh:\/\/)[^\s'"\\]+$|^[A-Za-z0-9._-]+@[A-Za-z0-9.-]+:[^\s'"\\]+$/)
// A branch git takes: no option, no `..`, no space or control character, not ending in `/` or `.lock`.
const branch = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .regex(/^(?!-)(?!.*\.\.)(?!.*\/\/)(?!.*\.lock$)(?!.*\/$)[A-Za-z0-9._/-]+$/)
// A folder of the repository: relative, each part a plain name.
const folder = z
  .string()
  .trim()
  .max(200)
  .regex(/^(?!\.)[A-Za-z0-9 _-][A-Za-z0-9 ._-]*(?:\/(?!\.)[A-Za-z0-9 _-][A-Za-z0-9 ._-]*)*$/)

export const bindingChange = z.object({
  address,
  branch: branch.default('main'),
  folder: folder.default('docs'),
  credentialId: z.string().max(100),
  // Each member's own credential first, this one when they have none (FR-G-04).
  perMember: z.boolean().default(false),
  // An MCP client configuration and an instructions file written into the bound folder (FR-G-15); off by default.
  agentFiles: z.boolean().default(false),
})

// The secret the git host calls with, shown when the binding is made (decision-28 point 8).
export const bindingMade = z.object({ id: z.string(), hookSecret: z.string() })

// As the git mark shows it (FR-G-17): to whoever reads the collection its repository, branch and last check;
// to whoever may change the binding, its details too.
export const binding = z
  .object({
    address: z.string(),
    branch: z.string(),
    fetchedAt: z.string().nullable(),
    details: z
      .object({
        id: z.string(),
        folder: z.string(),
        perMember: z.boolean(),
        agentFiles: z.boolean(),
        // Its kind and name, never its value; none once deleted.
        credential: z.object({ kind: z.enum(['token', 'ssh']), name: z.string() }).nullable(),
        pushedAt: z.string().nullable(),
        calledAt: z.string().nullable(),
        error: z.string().nullable(),
      })
      .readonly()
      .nullable(),
  })
  .readonly()

// The bindings in shared collections, as the administration lists them (FR-G-12, FR-G-17).
export const bindingList = z.object({
  bindings: z
    .array(
      z
        .object({
          collection: z.object({ id: z.string(), name: z.string() }).readonly(),
          // The bound document, when it is one subtree of the collection (FR-G-01).
          document: z.object({ id: z.string(), title: z.string() }).readonly().nullable(),
          address: z.string(),
          branch: z.string(),
          folder: z.string(),
          fetchedAt: z.string().nullable(),
          error: z.string().nullable(),
        })
        .readonly(),
    )
    .readonly(),
})

export type BindingList = z.infer<typeof bindingList>
export type BindingChange = z.infer<typeof bindingChange>
export type Binding = z.infer<typeof binding>
