// Searches on worker threads (decision-32): one by default, `HOMELAB_SEARCH_WORKERS` for more, so that a search
// never holds the main thread and more cores serve more people (NFR-004). Each worker opens the database read-only
// and runs the whole search; a worker that stops fails the searches it held and is started again at the next.
import { Worker } from 'node:worker_threads'
import { searchResults, type SearchQuery, type SearchResult } from '@homelab/contract/search'
import { z } from 'zod'
import type { Member } from '../identity/identity.ts'

export type Find = (
  member: Member,
  asked: SearchQuery,
  wanted: number,
) => Promise<readonly SearchResult[]>

const answer = z.object({
  id: z.number(),
  results: searchResults.shape.results.optional(),
  error: z.string().optional(),
})

// The worker's file: the source when the server runs its TypeScript, the compiled file in the desktop app's bundle.
const workerFile = new URL(
  import.meta.url.endsWith('.ts') ? './search-worker.ts' : './search-worker.mjs',
  import.meta.url,
)

export const searchPool = (file: string, count: number) => {
  // Each slot's running worker and the searches it holds, both replaced when it stops.
  const slots = Array.from(
    { length: count },
    () =>
      undefined as
        | { worker: Worker; jobs: Map<number, PromiseWithResolvers<readonly SearchResult[]>> }
        | undefined,
  )
  let next = 0
  // Started at its first search: a server with no searches, as most tests are, starts none.
  const start = (at: number) => {
    const worker = new Worker(workerFile, { workerData: { file } })
    worker.unref()
    const running = {
      worker,
      jobs: new Map<number, PromiseWithResolvers<readonly SearchResult[]>>(),
    }
    worker.on('message', (message: unknown) => {
      const { id, results, error } = answer.parse(message)
      const job = running.jobs.get(id)
      running.jobs.delete(id)
      if (error === undefined) job?.resolve(results ?? [])
      else job?.reject(new Error(error))
    })
    // Its own searches failed, and its slot left for the next search to fill.
    const stopped = (reason: string) => {
      if (slots[at] === running) slots[at] = undefined
      for (const job of running.jobs.values()) job.reject(new Error(reason))
      running.jobs.clear()
    }
    worker.on('error', (error: unknown) => {
      stopped(error instanceof Error ? error.message : 'the search worker failed')
    })
    worker.on('exit', (code) => {
      stopped(`the search worker stopped (${String(code)})`)
    })
    slots[at] = running
    return running
  }
  // To the worker with the fewest searches waiting.
  const find: Find = async (member, asked, wanted) => {
    let at = 0
    for (const [index, slot] of slots.entries())
      if ((slot?.jobs.size ?? 0) < (slots[at]?.jobs.size ?? 0)) at = index
    const running = slots[at] ?? start(at)
    const id = next++
    const job = Promise.withResolvers<readonly SearchResult[]>()
    running.jobs.set(id, job)
    // oxlint-disable-next-line unicorn/require-post-message-target-origin -- a worker thread, not a window
    running.worker.postMessage({ id, member, asked, wanted })
    return job.promise
  }
  const close = async (): Promise<void> => {
    await Promise.all(slots.map(async (slot) => slot?.worker.terminate()))
  }
  return { find, close }
}
