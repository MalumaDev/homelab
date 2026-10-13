import { expect, test } from 'vitest'
import * as Y from 'yjs'
import { collab, eventually } from '../test/collab.ts'

// One participant: its own document, and when it first saw each change.
interface Participant {
  readonly name: string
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

const percentile = (values: readonly number[], share: number): number => {
  const sorted = values.toSorted((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))] ?? 0
}

// NFR-003: 5 members typing and 5 agents writing at once on one document, every change seen by every other
// participant within a second. Members type a short paragraph every 200 ms; agents, who arrive with S8, are
// stood in for by connections writing a paragraph of 400 characters every 500 ms (through the network, which
// is slower than the server-side path agents will take). Six seconds of writing.
test('AC-NFR-003-1 five members and five agents editing one document see every change within a second', async () => {
  const { connect, open } = await collab()
  const accounts = ['sub-writer', 'sub-coll-admin', 'sub-admin']
  const participants: Participant[] = []
  const sent = new Map<string, number>()
  const writerOf = new Map<string, string>()
  for (let index = 0; index < 10; index++) {
    const { doc } = await connect(accounts[index % accounts.length] ?? 'sub-writer', open)
    const participant: Participant = {
      name: index < 5 ? `member${String(index)}` : `agent${String(index - 5)}`,
      doc,
      seen: new Map(),
    }
    // When a change arrives, every change sent and not yet seen here is looked for once.
    doc.on('update', () => {
      const text = textOf(doc)
      const at = performance.now()
      for (const marker of sent.keys()) {
        if (!participant.seen.has(marker) && text.includes(marker)) participant.seen.set(marker, at)
      }
    })
    participants.push(participant)
  }

  const until = performance.now() + 6000
  const writers = participants.map(async (participant, index) => {
    const member = index < 5
    let count = 0
    while (performance.now() < until) {
      const marker = `${participant.name}-${String(count++)}-mark`
      writerOf.set(marker, participant.name)
      sent.set(marker, performance.now())
      participant.seen.set(marker, performance.now())
      write(participant.doc, marker, member ? 20 : 400)
      await new Promise((resolve) => {
        setTimeout(resolve, member ? 200 : 500)
      })
    }
  })
  await Promise.all(writers)
  await eventually(() => participants.every((each) => each.seen.size === sent.size))

  // Every change, as each of the nine other participants first saw it.
  const others = participants.flatMap((each) =>
    [...sent]
      .filter(([marker]) => writerOf.get(marker) !== each.name)
      .map(([marker, at]) => (each.seen.get(marker) ?? Number.POSITIVE_INFINITY) - at),
  )
  const summary = {
    changes: sent.size,
    observations: others.length,
    p50: Math.round(percentile(others, 0.5)),
    p95: Math.round(percentile(others, 0.95)),
    max: Math.round(Math.max(...others)),
  }
  // The measurement, for the plan's evidence.
  console.info(`NFR-003 ${JSON.stringify(summary)}`)
  expect(summary.max).toBeLessThan(1000)
  // The final content holds every change, the same for all.
  const final = textOf(participants[0]?.doc ?? new Y.Doc())
  for (const marker of sent.keys()) expect(final).toContain(marker)
  for (const each of participants) expect(textOf(each.doc)).toBe(final)
}, 30_000)
