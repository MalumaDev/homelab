import { describe, expect, test } from 'vitest'
import { collab, eventually, type } from '../test/collab.ts'

// A clock the test moves on, from now.
const clock = () => {
  const state = { at: Date.now() }
  return {
    now: () => new Date(state.at),
    forward: (minutes: number) => {
      state.at += minutes * 60_000
    },
  }
}

const setUp = async () => {
  const time = clock()
  // Stores within 20 ms of a change, so a test does not wait the default 2 s for each.
  const context = await collab({ HOMELAB_COLLAB_DEBOUNCE_MS: '20' }, time.now)
  // Each version with its authors, in order.
  const versions = async () => {
    const rows = await context.db
      .selectFrom('versions')
      .select(['id', 'created_at', 'content'])
      .where('document_id', '=', context.open)
      .orderBy('created_at')
      .execute()
    const by = await context.db
      .selectFrom('version_authors')
      .select(['version_id', 'member_id', 'agent'])
      .orderBy('position')
      .execute()
    return rows.map((row) => ({
      ...row,
      authors: by.filter((each) => each.version_id === row.id).map((each) => each.member_id),
      agents: by.filter((each) => each.version_id === row.id).map((each) => each.agent),
    }))
  }
  return { ...context, time, versions }
}

// A document's versions while it is edited in real time (FR-D-01, FR-D-02).
describe('versions', () => {
  test('AC-D-02-1 twelve minutes of typing at a five-minute interval leave at most three versions, the last with the final content', async () => {
    const { open, connect, body, time, versions, memberId } = await setUp()
    const writer = await connect('sub-writer', open)
    for (let minute = 0; minute < 12; minute++) {
      type(writer.doc, `minute ${String(minute)}`)
      await eventually(async () =>
        (await body('sub-writer', open)).includes(`minute ${String(minute)}`),
      )
      time.forward(1)
    }
    writer.provider.destroy()
    await eventually(async () =>
      (await versions()).some((version) => version.content.includes('minute 11')),
    )
    const made = await versions()
    expect(made.length).toBeLessThanOrEqual(3)
    expect(made.length).toBeGreaterThan(1)
    expect(made.at(-1)?.content).toContain('minute 11')
    const writerId = await memberId('sub-writer')
    expect(made.every((version) => version.authors.join() === writerId)).toBe(true)
  })

  test('AC-D-01-1 a version says when and by whom, each member’s change their own', async () => {
    const { open, connect, body, time, versions, memberId } = await setUp()
    const writer = await connect('sub-writer', open)
    type(writer.doc, 'by the writer')
    await eventually(async () => (await body('sub-writer', open)).includes('by the writer'))
    writer.provider.destroy()
    await eventually(async () => (await versions()).length === 1)
    time.forward(2)
    const admin = await connect('sub-coll-admin', open)
    type(admin.doc, 'by the administrator')
    await eventually(async () => (await body('sub-writer', open)).includes('by the administrator'))
    admin.provider.destroy()
    await eventually(async () => (await versions()).length === 2)
    const [first, second] = await versions()
    expect(first?.authors).toEqual([await memberId('sub-writer')])
    expect(second?.authors).toEqual([await memberId('sub-coll-admin')])
    expect(first?.agents).toEqual([null])
    expect(Date.parse(second?.created_at ?? '') - Date.parse(first?.created_at ?? '')).toBe(120_000)
  })

  test('AC-D-01-3 two members who both change a document before the next version are both named, the first first', async () => {
    const { open, connect, body, versions, memberId } = await setUp()
    const admin = await connect('sub-coll-admin', open)
    const writer = await connect('sub-writer', open)
    type(admin.doc, 'first from the administrator')
    await eventually(async () =>
      (await body('sub-writer', open)).includes('first from the administrator'),
    )
    type(writer.doc, 'then from the writer')
    type(admin.doc, 'and the administrator again')
    await eventually(async () =>
      (await body('sub-writer', open)).includes('and the administrator again'),
    )
    writer.provider.destroy()
    admin.provider.destroy()
    await eventually(async () => (await versions()).length === 1)
    expect((await versions())[0]?.authors).toEqual([
      await memberId('sub-coll-admin'),
      await memberId('sub-writer'),
    ])
  })

  test('a document opened and left unchanged records no version', async () => {
    const { open, connect, versions } = await setUp()
    const reader = await connect('sub-reader', open)
    const writer = await connect('sub-writer', open)
    reader.provider.destroy()
    writer.provider.destroy()
    await new Promise((resolve) => {
      setTimeout(resolve, 300)
    })
    expect(await versions()).toEqual([])
  })
})
