import { toYDoc } from '@homelab/editor-schema/state'
import type { JSONContent } from '@tiptap/core'
import { describe, expect, test } from 'vitest'
import * as Y from 'yjs'
import { field } from '../test/app.ts'
import { collab, eventually, holds, type } from '../test/collab.ts'
import { idOf } from '../test/team.ts'

// The agent writes, in the API (S8 step 4b; FR-G-07, FR-G-09, FR-G-14, FR-G-22): a passage or a section replaced,
// merged into the live document as the agent, a version of its own; a comment; mentions only where the token
// allows them.
const setUp = async () => {
  const context = await collab()
  const { as, call, db, server, team: collection } = context
  const tokenFor = async (account: string, options: object = {}) => {
    const made = await call(as(account), 'POST', '/api/tokens', {
      name: 'Review agent',
      access: 'write',
      ...options,
    })
    return String(field(made.json(), 'token'))
  }
  const agent =
    (token: string) => async (method: 'GET' | 'POST' | 'PUT', url: string, body?: object) =>
      server.inject({
        method,
        url,
        headers: { authorization: `Bearer ${token}` },
        ...(body ? { body } : {}),
      })
  // A document with this content, as the editor would have stored it.
  const made = async (title: string, content: JSONContent) => {
    const id = idOf(
      await call(as('sub-writer'), 'POST', `/api/collections/${collection}/documents`, { title }),
    )
    await db
      .updateTable('documents')
      .set({ content: JSON.stringify(content), body: '' })
      .where('id', '=', id)
      .execute()
    await db
      .insertInto('yjs_state')
      .values({
        document_id: id,
        state: Buffer.from(Y.encodeStateAsUpdate(toYDoc(content, 'full'))),
        updated_at: new Date().toISOString(),
      })
      .execute()
    return id
  }
  const markdownOf = async (token: string, id: string) =>
    String(field((await agent(token)('GET', `/api/agent/documents/${id}`)).json(), 'markdown'))
  return { ...context, tokenFor, agent, made, markdownOf }
}

const paragraph = (text: string, attrs: Readonly<Record<string, unknown>> = {}) => ({
  type: 'paragraph',
  attrs,
  content: [{ type: 'text', text }],
})
const heading = (level: number, text: string) => ({
  type: 'heading',
  attrs: { level },
  content: [{ type: 'text', text }],
})
const doc = (...content: readonly JSONContent[]): JSONContent => ({
  type: 'doc',
  content: [...content],
})

describe('the agent writes', () => {
  test('AC-G-07-1 an agent changes what its member may edit, comments on what they may read, and changes nothing else', async () => {
    // The writer edits the team's documents, and may only read "Open", whose editing is narrowed to another.
    const { as, call, grant, memberId, tokenFor, agent, made, open: only } = await setUp()
    await grant(only, 'edit', 'member', await memberId('sub-coll-admin'))
    const mine = await made('Mine', doc(paragraph('The old words.')))
    const writer = agent(await tokenFor('sub-writer'))
    const changed = await writer('PUT', `/api/agent/documents/${mine}`, {
      old: 'old words',
      new: 'new words',
    })
    expect(changed.statusCode).toBe(200)
    expect(
      String(field((await call(as('sub-writer'), 'GET', `/api/documents/${mine}`)).json(), 'body')),
    ).toContain('The new words.')
    const commented = await writer('POST', `/api/agent/documents/${only}/comments`, {
      text: 'Is this still right?',
    })
    expect(commented.statusCode).toBe(201)
    const refused = await writer('PUT', `/api/agent/documents/${only}`, { old: 'x', new: 'y' })
    expect(refused.json()).toMatchObject({ status: 403, code: 'no-edit-right' })
  })

  test('AC-G-14-2 a change to what the member may only read is refused, naming the missing edit right', async () => {
    const { tokenFor, agent, open } = await setUp()
    const refused = await agent(await tokenFor('sub-reader'))(
      'PUT',
      `/api/agent/documents/${open}`,
      {
        section: 'any',
        markdown: '## Any',
      },
    )
    expect(refused.statusCode).toBe(403)
    expect(refused.json()).toMatchObject({ code: 'no-edit-right' })
  })

  test('AC-G-07-4 a section replaced alone; one no longer there is refused', async () => {
    const { tokenFor, made, agent, markdownOf } = await setUp()
    const id = await made(
      'Runbook',
      doc(heading(2, 'Step 1'), paragraph('First.'), heading(2, 'Step 2'), paragraph('Second.')),
    )
    const token = await tokenFor('sub-writer')
    const call = agent(token)
    const replaced = await call('PUT', `/api/agent/documents/${id}`, {
      section: 'step-1',
      markdown: '## Step 1\n\nFirst, check the backups.',
    })
    expect(replaced.statusCode).toBe(200)
    expect(await markdownOf(token, id)).toBe(
      '## Step 1\n\nFirst, check the backups.\n\n## Step 2\n\nSecond.',
    )
    const gone = await call('PUT', `/api/agent/documents/${id}`, {
      section: 'step-7',
      markdown: '## Step 7',
    })
    expect(gone.statusCode).toBe(409)
    expect(gone.json()).toMatchObject({ code: 'no-such-section' })
  })

  test('AC-G-07-5 a passage replaced while a member types: their typing and the attributes outside it kept, a version restorable as any other; found twice or not at all, refused with the count', async () => {
    const { as, call, connect, tokenFor, made, agent } = await setUp()
    const id = await made(
      'Notes',
      doc(
        paragraph('Centred and kept.', { textAlign: 'center' }),
        paragraph('The firewall is open.'),
        paragraph('Twice here. Twice here.'),
      ),
    )
    const member = await connect('sub-coll-admin', id)
    type(member.doc, 'Typed meanwhile.')
    await eventually(() => member.provider.unsyncedChanges === 0)
    const write = agent(await tokenFor('sub-writer'))
    const replaced = await write('PUT', `/api/agent/documents/${id}`, {
      old: 'firewall is open',
      new: 'firewall is closed',
    })
    expect(replaced.statusCode).toBe(200)
    await eventually(() => holds(member.doc, 'firewall is closed'))
    expect(holds(member.doc, 'Typed meanwhile.')).toBe(true)
    const blocks: unknown = member.doc.getXmlFragment('default').toJSON()
    expect(String(blocks)).toContain('textAlign="center"')

    for (const [old, count] of [
      ['Twice here.', 2],
      ['Not there', 0],
    ] as const) {
      const refused = await write('PUT', `/api/agent/documents/${id}`, { old, new: 'x' })
      expect(refused.statusCode).toBe(409)
      expect(refused.json()).toMatchObject({
        code: 'passage-not-once',
        violations: [{ path: 'old', code: 'found', measured: count }],
      })
    }

    const history = await call(as('sub-writer'), 'GET', `/api/documents/${id}/versions`)
    expect(JSON.stringify(history.json())).toContain('Review agent')
    // The version before the agent's, the member's typing in it, restored as any other.
    const versions = field(history.json(), 'versions')
    const before: unknown = Array.isArray(versions) ? versions[1] : undefined
    const restored = await call(
      as('sub-writer'),
      'POST',
      `/api/versions/${String(field(before, 'id'))}/restore`,
    )
    expect(restored.statusCode).toBeLessThan(300)
    await eventually(() => holds(member.doc, 'firewall is open'))
    expect(holds(member.doc, 'Typed meanwhile.')).toBe(true)
  })

  test('AC-G-09-1 the history and the audit show the agent and the member it acts for', async () => {
    const { as, call, db, memberId, tokenFor, made, agent } = await setUp()
    const id = await made('Notes', doc(paragraph('Before.')))
    await agent(await tokenFor('sub-writer'))('PUT', `/api/agent/documents/${id}`, {
      old: 'Before.',
      new: 'After.',
    })
    const history = await call(as('sub-writer'), 'GET', `/api/documents/${id}/versions`)
    const versions = field(history.json(), 'versions')
    expect(JSON.stringify(Array.isArray(versions) ? versions[0] : undefined)).toContain(
      '{"name":"Writer","agent":"Review agent"}',
    )
    const entry = await db
      .selectFrom('audit')
      .select(['actor_member', 'actor_agent'])
      .where('action', '=', 'document.version')
      .where('target_id', '=', id)
      .executeTakeFirstOrThrow()
    expect(entry).toEqual({
      actor_member: await memberId('sub-writer'),
      actor_agent: 'Review agent',
    })
  })

  test('AC-G-22-1 an agent mentions no one unless its token allows it; followers are told of its comment as of any other', async () => {
    const { as, call, db, memberId, tokenFor, agent, made, open } = await setUp()
    const nina = await memberId('sub-reader')
    const mention = `[@Reader](mention:${nina})`
    const notificationsOf = async (kind: string) =>
      db
        .selectFrom('notifications')
        .select('id')
        .where('member_id', '=', nina)
        .where('kind', '=', kind)
        .execute()
    // Nina commented before, so she follows the document's comments.
    await call(as('sub-reader'), 'POST', `/api/documents/${open}/comments`, { text: 'Hello.' })

    const plain = agent(await tokenFor('sub-writer'))
    await plain('POST', `/api/agent/documents/${open}/comments`, { text: `Look, ${mention}.` })
    const read = await plain('GET', `/api/agent/documents/${open}/comments`)
    expect(JSON.stringify(read.json())).toContain('Look, @Reader.')
    expect(await notificationsOf('mention')).toHaveLength(0)
    expect(await notificationsOf('comment')).toHaveLength(1)
    // The comments rail names the agent beside its member (FR-G-09).
    expect(
      (await call(as('sub-reader'), 'GET', `/api/documents/${open}/comments`)).json(),
    ).toMatchObject({
      threads: [
        { comments: [{ text: 'Hello.', agent: null }] },
        { comments: [{ text: 'Look, @Reader.', agent: 'Review agent' }] },
      ],
    })
    const mine = await made('Mine', doc(paragraph('Ask someone.')))
    await plain('PUT', `/api/agent/documents/${mine}`, { old: 'someone', new: mention })
    expect(
      String(field((await call(as('sub-writer'), 'GET', `/api/documents/${mine}`)).json(), 'body')),
    ).toContain('Ask @Reader.')
    expect(await notificationsOf('mention')).toHaveLength(0)

    const mentions = agent(
      await tokenFor('sub-coll-admin', { name: 'Mentioning agent', mentions: true }),
    )
    await mentions('POST', `/api/agent/documents/${open}/comments`, { text: `Look, ${mention}.` })
    expect(await notificationsOf('mention')).toHaveLength(1)
    expect((await call(as('sub-writer'), 'GET', '/api/tokens')).json()).toMatchObject({
      tokens: [{ name: 'Review agent', mentions: false }],
    })
  })

  test('only a write token writes; nothing its member may not read is reached; the agent is present while it writes', async () => {
    const { tokenFor, agent, made, connect, secret, open } = await setUp()
    const reads = agent(await tokenFor('sub-writer', { name: 'Reading agent', access: 'read' }))
    expect(
      (await reads('PUT', `/api/agent/documents/${open}`, { old: 'a', new: 'b' })).statusCode,
    ).toBe(403)
    expect(
      (await reads('POST', `/api/agent/documents/${open}/comments`, { text: 'x' })).statusCode,
    ).toBe(403)
    const outsider = agent(await tokenFor('sub-reader'))
    expect(
      (await outsider('PUT', `/api/agent/documents/${secret}`, { old: 'a', new: 'b' })).statusCode,
    ).toBe(404)
    expect(
      (await outsider('POST', `/api/agent/documents/${secret}/comments`, { text: 'x' })).statusCode,
    ).toBe(404)
    const id = await made('Notes', doc(paragraph('Before.')))
    const member = await connect('sub-coll-admin', id)
    const seen: boolean[] = []
    member.provider.awareness?.on('change', () => {
      for (const state of member.provider.awareness?.getStates().values() ?? []) {
        const user: unknown = state['user']
        if (field(user, 'agent') === true && field(user, 'name') === 'Review agent') seen.push(true)
      }
    })
    const wrote = await agent(await tokenFor('sub-writer'))('PUT', `/api/agent/documents/${id}`, {
      old: 'Before.',
      new: 'After.',
    })
    expect(wrote.statusCode).toBe(200)
    await eventually(() => seen.length > 0)
  })
})
