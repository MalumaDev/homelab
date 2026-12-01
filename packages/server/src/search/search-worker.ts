// One search worker (decision-32): the database opened read-only, each search asked by the main thread run whole
// and its results sent back.
import { parentPort, workerData } from 'node:worker_threads'
import { searchQuery } from '@homelab/contract/search'
import { z } from 'zod'
import type { Member } from '../identity/identity.ts'
import { openReader } from '../storage/database.ts'
import { findDocuments } from './search.ts'

const asked = z.object({
  id: z.number(),
  member: z.custom<Member>(),
  asked: searchQuery,
  wanted: z.number(),
})

const reply = (payload: Readonly<Record<string, unknown>>): void => {
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- a worker thread, not a window
  parentPort?.postMessage(payload)
}

const db = openReader(z.object({ file: z.string() }).parse(workerData).file)
parentPort?.on('message', (message: unknown) => {
  const job = asked.parse(message)
  findDocuments(db, job.member, job.asked, job.wanted).then(
    (results) => {
      reply({ id: job.id, results })
    },
    (error: unknown) => {
      reply({ id: job.id, error: error instanceof Error ? error.message : 'the search failed' })
    },
  )
})
