import { HocuspocusProvider } from '@hocuspocus/provider'
import { randomUUID } from 'node:crypto'
import { expect, test } from 'vitest'
import * as Y from 'yjs'
import { field } from '../test/app.ts'
import { collab, eventually, type } from '../test/collab.ts'
import { measured, percentile, scale, seconds, sequence } from '../test/load.ts'

const documents = 10_000 * scale
const readers = 5 * scale
const writers = 5 * scale

// NFR-001 at the reference load (CON-008: 20 people, 5 at the same time, agents among them), or `NFR_SCALE` times
// it (NFR-004): 10,000 documents of about 300 words; 5 members opening documents one after another as the page
// does (the document, a ticket for real time, its content synced), while 5 participants, members and agents,
// write a paragraph each second into documents of their own. Each opening is timed from the first request until
// the content is there.
test(
  measured('AC-NFR-001-1', '95% of documents show their content within a second'),
  async () => {
    // Every reader here comes from one address: the tickets' limit per address (120 a minute) lifted, as it
    // would not hold back people at their own addresses.
    const {
      as,
      call,
      db,
      team: collection,
      url,
      connect,
    } = await collab({
      HOMELAB_COLLAB_RATE: '100000',
    })
    const writer = await db
      .selectFrom('members')
      .select('id')
      .where('subject', '=', 'sub-writer')
      .executeTakeFirstOrThrow()
    const random = sequence(11)
    const paragraph = () =>
      Array.from({ length: 60 }, () => Math.floor(random() * 36 ** 5).toString(36)).join(' ')
    const ids: string[] = []
    const now = new Date().toISOString()
    for (let start = 0; start < documents; start += 500) {
      const rows = Array.from({ length: Math.min(500, documents - start) }, () => {
        const id = randomUUID()
        ids.push(id)
        return {
          id,
          collection_id: collection,
          parent_id: null,
          title: paragraph().slice(0, 30),
          body: Array.from({ length: 5 }, paragraph).join('\n\n'),
          content: null,
          created_at: now,
          updated_at: now,
          created_by: writer.id,
        }
      })
      await db.insertInto('documents').values(rows).execute()
    }
    // Not indexed: searching is NFR-002's measure, and the index brought up to date would weigh on this one.
    await db.deleteFrom('search_pending').execute()

    const until = performance.now() + seconds * 1000
    // The writers, each in a document no reader opens.
    const writing = Array.from({ length: writers }, async (_, index) => {
      const { doc } = await connect('sub-writer', ids[index] ?? '')
      let count = 0
      while (performance.now() < until) {
        type(doc, `writer${String(index)} paragraph ${String(count++)}`)
        await new Promise((resolve) => {
          setTimeout(resolve, 1000)
        })
      }
    })
    const times: number[] = []
    const reading = Array.from({ length: readers }, async () => {
      while (performance.now() < until) {
        const document = ids[writers + Math.floor(random() * (ids.length - writers))] ?? ''
        const started = performance.now()
        const view = await call(as('sub-reader'), 'GET', `/api/documents/${document}`)
        expect(view.statusCode).toBe(200)
        const ticket = await call(as('sub-reader'), 'POST', `/api/documents/${document}/collab`)
        const doc = new Y.Doc()
        const provider = new HocuspocusProvider({
          url,
          name: document,
          document: doc,
          token: String(field(ticket.json(), 'token')),
        })
        await eventually(() => doc.getXmlFragment('default').length > 0, 10_000)
        times.push(performance.now() - started)
        provider.destroy()
      }
    })
    await Promise.all([...writing, ...reading])
    const p95 = percentile(times, 0.95)
    console.info(
      `NFR-001 ${JSON.stringify({ scale, documents, readers, writers, seconds, openings: times.length, p50: Math.round(percentile(times, 0.5)), p95: Math.round(p95), max: Math.round(Math.max(...times)) })}`,
    )
    expect(p95).toBeLessThan(1000)
  },
  120_000 + seconds * 1000,
)
