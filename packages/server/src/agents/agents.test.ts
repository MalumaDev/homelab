import { tokenList } from '@homelab/contract/tokens'
import { describe, expect, test } from 'vitest'
import { indexPending } from '../search/search-index.ts'
import { field } from '../test/app.ts'
import { idOf, team } from '../test/team.ts'

// The agent's operations in the API (S8 step 4, FR-G-07, FR-G-14, FR-G-21): a document as markdown, its outline and
// one section; search by passages, a page at a time; a document's comments; the API's description.
const setUp = async () => {
  const context = await team()
  const { as, call, db, server, team: collection } = context
  const tokenFor = async (account: string, access: 'read' | 'write' = 'read') => {
    const made = await call(as(account), 'POST', '/api/tokens', { name: `Agent ${access}`, access })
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
  // A document with this markdown, as the editor would load it, indexed.
  const write = async (id: string, body: string) => {
    await db.updateTable('documents').set({ body, content: null }).where('id', '=', id).execute()
    await indexPending(db)
  }
  const made = async (title: string, body: string) => {
    const id = idOf(
      await call(as('sub-writer'), 'POST', `/api/collections/${collection}/documents`, { title }),
    )
    await write(id, body)
    return id
  }
  return { ...context, tokenFor, agent, write, made }
}

const twenty = Array.from(
  { length: 20 },
  (_, at) => `## Step ${String(at + 1)}\n\nWhat to do in step ${String(at + 1)}.`,
).join('\n\n')

describe("the agent's operations", () => {
  test('AC-G-07-4 the outline, then one section alone; a section no longer there answered with the outline; a long document answered with its outline', async () => {
    const { tokenFor, agent, write, made } = await setUp()
    const id = await made('Runbook', twenty)
    const call = agent(await tokenFor('sub-writer'))
    const outline = await call('GET', `/api/agent/documents/${id}?outline=true`)
    expect(outline.statusCode).toBe(200)
    const headings = field(outline.json(), 'outline')
    expect(Array.isArray(headings) && headings.length).toBe(20)
    expect(Array.isArray(headings) && headings[6]).toEqual({
      id: 'step-7',
      level: 2,
      title: 'Step 7',
    })
    expect(field(outline.json(), 'markdown')).toBeNull()

    const section = await call('GET', `/api/agent/documents/${id}?section=step-7`)
    expect(section.json()).toMatchObject({
      markdown: '## Step 7\n\nWhat to do in step 7.',
      outline: null,
      note: null,
    })

    await write(id, twenty.replace('## Step 7\n\n', ''))
    const gone = await call('GET', `/api/agent/documents/${id}?section=step-7`)
    expect(gone.statusCode).toBe(200)
    expect(field(gone.json(), 'markdown')).toBeNull()
    expect(field(gone.json(), 'note')).toMatch(/step-7/)
    const now = field(gone.json(), 'outline')
    expect(Array.isArray(now) && now.length).toBe(19)

    const long = await made('Long', `# Long\n\n${'word '.repeat(30_000)}`)
    const whole = await call('GET', `/api/agent/documents/${long}`)
    expect(whole.json()).toMatchObject({
      markdown: null,
      outline: [{ id: 'long', level: 1, title: 'Long' }],
    })
    expect(field(whole.json(), 'note')).toMatch(/100,000 characters/)
    // A short one is read whole.
    expect(field((await call('GET', `/api/agent/documents/${id}`)).json(), 'markdown')).toMatch(
      /^## Step 1\n\nWhat to do in step 1\./,
    )
  })

  test('AC-G-14-2 reading says whether the agent may change the document and comment on it', async () => {
    const { tokenFor, agent, open } = await setUp()
    const reader = agent(await tokenFor('sub-reader', 'write'))
    expect((await reader('GET', `/api/agent/documents/${open}`)).json()).toMatchObject({
      title: 'Open',
      mayChange: false,
      mayComment: true,
    })
    const writer = agent(await tokenFor('sub-writer', 'write'))
    expect((await writer('GET', `/api/agent/documents/${open}`)).json()).toMatchObject({
      mayChange: true,
      mayComment: true,
    })
    // A read-only token changes nothing, whatever its member may do.
    const reads = agent(await tokenFor('sub-writer'))
    expect((await reads('GET', `/api/agent/documents/${open}`)).json()).toMatchObject({
      mayChange: false,
      mayComment: false,
    })
  })

  test('AC-G-07-6 ten passages and where the next page starts; a hundred asked gives fifty', async () => {
    const { tokenFor, agent, db, made } = await setUp()
    for (let at = 0; at < 60; at += 1)
      await made(`Note ${String(at)}`, `The firewall rule number ${String(at)}.`)
    await indexPending(db)
    const call = agent(await tokenFor('sub-writer'))
    const first = await call('GET', '/api/agent/search?words=firewall')
    expect(first.statusCode).toBe(200)
    const results = field(first.json(), 'results')
    expect(Array.isArray(results) && results.length).toBe(10)
    const top: unknown = Array.isArray(results) ? results[0] : undefined
    expect(field(top, 'title')).toMatch(/^Note /)
    expect(field(top, 'passage')).toMatch(/firewall rule number/)
    expect(field(first.json(), 'next')).toBe(10)
    const many = await call('GET', '/api/agent/search?words=firewall&limit=100')
    expect(field(many.json(), 'results')).toHaveLength(50)
    expect(field(many.json(), 'next')).toBe(50)
    const last = await call('GET', '/api/agent/search?words=firewall&limit=50&from=50')
    expect(field(last.json(), 'results')).toHaveLength(10)
    expect(field(last.json(), 'next')).toBeNull()
  })

  test('AC-G-07-3 a document’s comments, with their authors and threads', async () => {
    const { as, call, tokenFor, agent, open } = await setUp()
    const thread = idOf(
      await call(as('sub-writer'), 'POST', `/api/documents/${open}/comments`, {
        text: 'Is this still right?',
      }),
    )
    await call(as('sub-reader'), 'POST', `/api/threads/${thread}/replies`, { text: 'Yes.' })
    const read = await agent(await tokenFor('sub-reader'))(
      'GET',
      `/api/agent/documents/${open}/comments`,
    )
    expect(read.statusCode).toBe(200)
    expect(read.json()).toEqual({
      threads: [
        {
          id: thread,
          quote: null,
          resolved: false,
          comments: [
            { author: 'Writer', agent: null, text: 'Is this still right?' },
            { author: 'Reader', agent: null, text: 'Yes.' },
          ],
        },
      ],
    })
  })

  test('AC-G-21-1 the API’s description to a session or a token, never to no one', async () => {
    const { as, call, server, tokenFor, agent } = await setUp()
    const bySession = await call(as('sub-reader'), 'GET', '/api/openapi.json')
    expect(bySession.statusCode).toBe(200)
    expect(field(bySession.json(), 'openapi')).toMatch(/^3\./)
    expect(JSON.stringify(field(bySession.json(), 'paths'))).toContain('/api/agent/search')
    expect((await agent(await tokenFor('sub-reader'))('GET', '/api/openapi.json')).statusCode).toBe(
      200,
    )
    expect((await server.inject('/api/openapi.json')).statusCode).toBe(401)
  })

  test('an agent reads the tree and nothing its member may not read (NFR-015)', async () => {
    const { as, call, tokenFor, agent, secret, team: collection } = await setUp()
    const reader = agent(await tokenFor('sub-reader'))
    const tree = await reader('GET', `/api/collections/${collection}/documents`)
    expect(tree.statusCode).toBe(200)
    expect(JSON.stringify(tree.json())).not.toContain('Secret')
    expect((await reader('GET', `/api/agent/documents/${secret}`)).statusCode).toBe(404)
    expect((await reader('GET', `/api/agent/documents/${secret}/comments`)).statusCode).toBe(404)
    expect(
      tokenList.parse((await call(as('sub-reader'), 'GET', '/api/tokens')).json()).tokens,
    ).toHaveLength(1)
    const outsider = agent(await tokenFor('sub-outsider'))
    expect(
      field((await outsider('GET', '/api/agent/search?words=open')).json(), 'results'),
    ).toEqual([])
    // No token, no session: nothing.
    expect((await call('', 'GET', `/api/agent/documents/${secret}`)).statusCode).toBe(401)
  })
})
