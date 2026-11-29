// The load measure (S10 step 1; AC-NFR-001-1, AC-NFR-002-1, AC-NFR-003-1, and AC-NFR-004-1 at `scale` 5): run
// from outside the container against the image started with set resources on the data `seed.ts` wrote, so that
// only the server spends them. Each target measured in turn for `seconds`, at the reference load (CON-008: 20
// people, 5 at once, agents among them) times `scale`; the 95th percentile against its target, the process
// failing when one is missed. `node packages/server/measure/load.ts <address> <scale> <seconds>`; `make measure`.
import { HocuspocusProvider } from '@hocuspocus/provider'
import * as Y from 'yjs'
import { z } from 'zod'
import { documentId, documents, editedId, sequence, sessionToken, word } from './seed.ts'

const [address = 'http://127.0.0.1:8380', scaleGiven = '1', secondsGiven = '600'] =
  process.argv.slice(2)
const scale = Number(scaleGiven)
const seconds = Number(secondsGiven)
const random = sequence(11)

const percentile = (values: readonly number[], share: number): number => {
  const sorted = values.toSorted((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))] ?? 0
}
const pause = async (ms: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
const call = async (member: number, method: 'GET' | 'POST', path: string): Promise<unknown> => {
  const answer = await fetch(`${address}${path}`, {
    method,
    headers: { cookie: `homelab_session=${sessionToken(member)}`, origin: address },
  })
  if (!answer.ok) throw new Error(`${method} ${path}: ${String(answer.status)}`)
  return answer.json()
}
// A document joined in real time, as the editor does: a ticket, then the connection.
const join = async (member: number, document: string) => {
  const ticket = await call(member, 'POST', `/api/documents/${document}/collab`)
  const doc = new Y.Doc()
  const provider = new HocuspocusProvider({
    url: `${address.replace('http', 'ws')}/api/collab`,
    name: document,
    document: doc,
    token: z.object({ token: z.string() }).parse(ticket).token,
  })
  return { doc, provider }
}
const until = async (check: () => boolean, within: number) => {
  const end = performance.now() + within
  while (!check()) {
    if (performance.now() > end) throw new Error(`not within ${String(within)} ms`)
    await pause(10)
  }
}
const paragraph = (doc: Y.Doc, text: string) => {
  const element = new Y.XmlElement('paragraph')
  element.insert(0, [new Y.XmlText(text)])
  doc.getXmlFragment('default').push([element])
}
// Met when 95% are within a second; NFR-003 asks it of every change.
const report = (
  target: string,
  times: readonly number[],
  extra: Readonly<Record<string, number>>,
  every = false,
) => {
  const p95 = percentile(times, 0.95)
  const max = times.reduce((most, each) => Math.max(most, each), 0)
  const summary = {
    target,
    scale,
    seconds,
    ...extra,
    count: times.length,
    p50: Math.round(percentile(times, 0.5)),
    p95: Math.round(p95),
    max: Math.round(max),
    met: (every ? max : p95) < 1000,
  }
  console.info(JSON.stringify(summary))
  return summary.met
}

// NFR-001: 5 members opening documents one after another, as the page does, while 5 write a paragraph a second.
const opening = async (): Promise<boolean> => {
  const end = performance.now() + seconds * 1000
  const writers = Array.from({ length: 5 * scale }, async (_, index) => {
    const { doc, provider } = await join(10 * scale + index, editedId(index))
    let count = 0
    while (performance.now() < end) {
      paragraph(doc, `writer${String(index)} ${String(count++)}`)
      await pause(1000)
    }
    provider.destroy()
  })
  const times: number[] = []
  const readers = Array.from({ length: 5 * scale }, async (_, member) => {
    while (performance.now() < end) {
      const document = documentId(Math.floor(random() * documents(scale)))
      const started = performance.now()
      await call(member, 'GET', `/api/documents/${document}`)
      const { doc, provider } = await join(member, document)
      await until(() => doc.getXmlFragment('default').length > 0, 30_000)
      times.push(performance.now() - started)
      provider.destroy()
    }
  })
  await Promise.all([...writers, ...readers])
  return report('NFR-001', times, { documents: documents(scale) })
}

const ask = (): string => {
  const kind = random()
  if (kind < 0.6) {
    const count = 1 + Math.floor(random() * 3)
    return `words=${encodeURIComponent(Array.from({ length: count }, () => word(random)).join(' '))}`
  }
  if (kind < 0.9) return `title=${encodeURIComponent(word(random).slice(0, 3))}`
  return `words=${encodeURIComponent(word(random))}&mine=true`
}

// NFR-002: 5 members searching, each asking again once answered: words, part of a title, or a word and a filter.
const searching = async (): Promise<boolean> => {
  const end = performance.now() + seconds * 1000
  const times: number[] = []
  await Promise.all(
    Array.from({ length: 5 * scale }, async (_, member) => {
      while (performance.now() < end) {
        const started = performance.now()
        await call(member, 'GET', `/api/search?${ask()}`)
        times.push(performance.now() - started)
      }
    }),
  )
  return report('NFR-002', times, { documents: documents(scale) })
}

// NFR-003: 5 members typing a short paragraph every 200 ms and 5 agents (stood in for by connections) writing 400
// characters every 500 ms in one document, `scale` documents so at once; each change timed until each of the nine
// others holds it. A fresh document each minute, so that it stays the size of a real one.
const editing = async (): Promise<boolean> => {
  const times: number[] = []
  let missing = 0
  for (let round = 0; round * 60 < seconds; round++) {
    const sent = new Map<string, number>()
    const groups = await Promise.all(
      Array.from({ length: scale }, async (_, group) => {
        const document = editedId(5 * scale + round * scale + group)
        return Promise.all(
          Array.from({ length: 10 }, async (_slot, index) => {
            const { doc, provider } = await join(group * 10 + index, document)
            await until(() => provider.isSynced, 30_000)
            const seen = new Map<string, number>()
            // Only what a change added is read, so that the measure costs little beside the server.
            doc.getXmlFragment('default').observe((event) => {
              const at = performance.now()
              for (const item of event.changes.added) {
                const content: readonly unknown[] = item.content.getContent()
                for (const added of content) {
                  const text: unknown = added instanceof Y.XmlElement ? added.get(0) : undefined
                  if (text instanceof Y.XmlText) {
                    const raw: unknown = text.toJSON()
                    const marker = typeof raw === 'string' ? (raw.split(' ')[0] ?? '') : ''
                    if (!seen.has(marker)) seen.set(marker, at)
                  }
                }
              }
            })
            return { name: `g${String(group)}-${String(index)}`, group, doc, provider, seen }
          }),
        )
      }),
    )
    const participants = groups.flat()
    const end = performance.now() + Math.min(60, seconds - round * 60) * 1000
    await Promise.all(
      participants.map(async (participant, index) => {
        const member = index % 10 < 5
        let count = 0
        while (performance.now() < end) {
          const marker = `${participant.name}-${String(count++)}`
          sent.set(marker, performance.now())
          participant.seen.set(marker, performance.now())
          paragraph(participant.doc, `${marker} ${'x'.repeat(member ? 20 : 400)}`)
          await pause(member ? 200 : 500)
        }
      }),
    )
    const mine = (group: number) =>
      [...sent.keys()].filter((marker) => marker.startsWith(`g${String(group)}-`))
    await until(
      () => participants.every((each) => mine(each.group).every((marker) => each.seen.has(marker))),
      30_000,
    ).catch(() => {
      missing++
    })
    for (const each of participants) {
      for (const marker of mine(each.group)) {
        if (marker.startsWith(`${each.name}-`)) continue
        times.push((each.seen.get(marker) ?? Number.POSITIVE_INFINITY) - (sent.get(marker) ?? 0))
      }
      each.provider.destroy()
    }
  }
  return report('NFR-003', times, { documentsAtOnce: scale, roundsMissingChanges: missing }, true)
}

const met = [await opening(), await searching(), await editing()]
process.exit(met.every(Boolean) ? 0 : 1)
