import { randomUUID } from 'node:crypto'
import { expect, test } from 'vitest'
import * as Y from 'yjs'
import { collab, eventually } from '../test/collab.ts'
import { measured, percentile, scale, seconds } from '../test/load.ts'

// One participant: its own document, which of the documents edited it is in, and when it first saw each change.
interface Participant {
  readonly name: string
  readonly group: number
  readonly doc: Y.Doc
  readonly seen: Map<string, number>
}

const textOf = (doc: Y.Doc): string => doc.getXmlFragment('default').toJSON()

// A change of its own: a paragraph with a word no one else writes, timed from now.
const write = (doc: Y.Doc, marker: string, length: number): void => {
  const paragraph = new Y.XmlElement('paragraph')
  paragraph.insert(0, [new Y.XmlText(`${marker} ${'x'.repeat(length)}`)])
  doc.getXmlFragment('default').push([paragraph])
}

// NFR-003: 5 members typing and 5 agents writing at once on one document, every change seen by every other
// participant within a second; at `NFR_SCALE` times the reference load (NFR-004), as many documents edited so at
// once. Members type a short paragraph every 200 ms; agents are stood in for by connections writing a paragraph
// of 400 characters every 500 ms (through the network, which is slower than the server-side path agents take).
// Six seconds of writing on every run, `NFR_SECONDS` when measured on purpose.
test(
  measured(
    'AC-NFR-003-1',
    'five members and five agents editing one document see every change within a second',
  ),
  async () => {
    const { connect, db, open, team: collection } = await collab()
    const writer = await db
      .selectFrom('members')
      .select('id')
      .where('subject', '=', 'sub-writer')
      .executeTakeFirstOrThrow()
    const documents = [open]
    const now = new Date().toISOString()
    for (let index = 1; index < scale; index++) {
      const id = randomUUID()
      documents.push(id)
      await db
        .insertInto('documents')
        .values({
          id,
          collection_id: collection,
          parent_id: null,
          title: `Edited at once ${String(index)}`,
          body: '',
          content: null,
          created_at: now,
          updated_at: now,
          created_by: writer.id,
        })
        .execute()
    }
    const accounts = ['sub-writer', 'sub-coll-admin', 'sub-admin']
    const participants: Participant[] = []
    const sent = new Map<string, number>()
    const writerOf = new Map<string, Participant>()
    for (const [group, document] of documents.entries()) {
      for (let index = 0; index < 10; index++) {
        const { doc } = await connect(accounts[index % accounts.length] ?? 'sub-writer', document)
        const participant: Participant = {
          name: `${index < 5 ? 'member' : 'agent'}${String(group)}-${String(index % 5)}`,
          group,
          doc,
          seen: new Map(),
        }
        // When a change arrives, every change sent and not yet seen here is looked for once.
        doc.on('update', () => {
          const text = textOf(doc)
          const at = performance.now()
          for (const marker of sent.keys()) {
            if (!participant.seen.has(marker) && text.includes(marker))
              participant.seen.set(marker, at)
          }
        })
        participants.push(participant)
      }
    }
    const mine = (participant: Participant) =>
      [...sent.keys()].filter((marker) => writerOf.get(marker)?.group === participant.group)

    const until =
      performance.now() + (process.env['NFR_SECONDS'] === undefined ? 6 : seconds) * 1000
    const writers = participants.map(async (participant) => {
      const member = participant.name.startsWith('member')
      let count = 0
      while (performance.now() < until) {
        const marker = `${participant.name}-${String(count++)}-mark`
        writerOf.set(marker, participant)
        sent.set(marker, performance.now())
        participant.seen.set(marker, performance.now())
        write(participant.doc, marker, member ? 20 : 400)
        await new Promise((resolve) => {
          setTimeout(resolve, member ? 200 : 500)
        })
      }
    })
    await Promise.all(writers)
    await eventually(
      () => participants.every((each) => mine(each).every((marker) => each.seen.has(marker))),
      5000,
    )

    // Every change, as each of the nine other participants in its document first saw it.
    const others = participants.flatMap((each) =>
      mine(each)
        .filter((marker) => writerOf.get(marker) !== each)
        .map(
          (marker) => (each.seen.get(marker) ?? Number.POSITIVE_INFINITY) - (sent.get(marker) ?? 0),
        ),
    )
    const summary = {
      scale,
      changes: sent.size,
      observations: others.length,
      p50: Math.round(percentile(others, 0.5)),
      p95: Math.round(percentile(others, 0.95)),
      max: Math.round(Math.max(...others)),
    }
    // The measurement, for the plan's evidence.
    console.info(`NFR-003 ${JSON.stringify(summary)}`)
    expect(summary.max).toBeLessThan(1000)
    // Each document's final content holds every change made in it, the same for all its participants.
    for (const group of documents.keys()) {
      const [first, ...rest] = participants.filter((each) => each.group === group)
      if (first === undefined) throw new Error('a document with no participants')
      const final = textOf(first.doc)
      for (const marker of mine(first)) expect(final).toContain(marker)
      for (const each of rest) expect(textOf(each.doc)).toBe(final)
    }
  },
  60_000 + seconds * 1000,
)
