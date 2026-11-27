import { describe, expect, test } from 'vitest'
import { collab, eventually, type } from '../test/collab.ts'
import { field } from '../test/app.ts'
import { gitCollection, temporary } from '../test/git.ts'
import { gitHost } from '../test/git-host.ts'
import { idOf } from '../test/team.ts'

const token = 'tok-push-3a7e10c4f2'

// A git collection bound to an empty repository, with its administrator's token; `perMember` as asked.
const setUp = async (perMember = false, agentFiles?: boolean) => {
  const dataDir = temporary('homelab-push-')
  const context = await collab({ HOMELAB_DATA_DIR: dataDir })
  const found = await gitCollection(context, dataDir)
  const host = await gitHost(token)
  await host.repository('runbooks')
  const { as, call } = context
  const credential = async (account: string, user?: string) =>
    idOf(
      await call(as(account), 'POST', '/api/credentials', {
        name: 'Token',
        kind: 'token',
        token,
        ...(user === undefined ? {} : { user }),
      }),
    )
  const bound = await call(
    as('sub-admin'),
    'POST',
    `/api/collections/${found.collection}/binding`,
    {
      address: host.address('runbooks'),
      branch: 'main',
      credentialId: await credential('sub-admin', 'binding'),
      perMember,
      ...(agentFiles === undefined ? {} : { agentFiles }),
    },
  )
  expect(bound.statusCode).toBe(201)
  const runbook = idOf(
    await call(as('sub-writer'), 'POST', `/api/collections/${found.collection}/documents`, {
      title: 'Runbook',
    }),
  )
  // A version by a member: typed, then left.
  const edit = async (account: string, words: string) => {
    const member = await context.connect(account, runbook)
    type(member.doc, words)
    await eventually(() => member.provider.unsyncedChanges === 0)
    member.provider.destroy()
  }
  const pushed = async (line: string) => {
    await eventually(async () => (await host.log('runbooks')).split('\n').includes(line), 15_000)
  }
  return { ...context, ...found, host, credential, runbook, edit, pushed }
}

// Every version recorded in a bound collection pushed, by its author (FR-G-02, FR-G-04; decision-28 point 4).
describe('versions pushed to the bound repository', { timeout: 30_000 }, () => {
  test('AC-G-02-1 two members record a version each: the repository receives two commits, each by its member', async () => {
    const { edit, pushed } = await setUp()
    await pushed('Writer|Create: Runbook')
    await edit('sub-writer', 'from the writer')
    await pushed('Writer|Edit: Runbook')
    await edit('sub-admin', 'from the admin')
    await pushed('Admin|Edit: Runbook')
  })

  test('AC-G-02-2 an agent records a version: the repository receives a commit authored by the agent for its member', async () => {
    const { as, call, server, runbook, pushed } = await setUp()
    await pushed('Writer|Create: Runbook')
    const made = await call(as('sub-writer'), 'POST', '/api/tokens', {
      name: 'Review agent',
      access: 'write',
    })
    const changed = await server.inject({
      method: 'PUT',
      url: `/api/agent/documents/${runbook}`,
      headers: { authorization: `Bearer ${String(field(made.json(), 'token'))}` },
      body: { append: 'Restart the service.' },
    })
    expect(changed.statusCode).toBe(200)
    await pushed('Review agent (for Writer)|Edit: Runbook')
  })

  test('AC-G-15-1 with the option on, the bound folder holds an MCP configuration and an instructions file, no secret; off, neither', async () => {
    const on = await setUp(false, true)
    await on.pushed('Writer|Create: Runbook')
    const configuration = (await on.host.file('runbooks', 'docs/.mcp.json')) ?? ''
    expect(JSON.parse(configuration)).toEqual({
      mcpServers: {
        homelab: {
          type: 'http',
          url: 'https://kb.example.test/mcp',
          headers: { Authorization: 'Bearer ${HOMELAB_TOKEN}' },
        },
      },
    })
    const instructions = (await on.host.file('runbooks', 'docs/AGENTS.md')) ?? ''
    expect(instructions).toContain('https://kb.example.test/agents/homelab.mjs')
    expect(instructions).toMatch(/comments and permissions live in the system/i)
    for (const text of [configuration, instructions]) expect(text).not.toMatch(/tok-|hl_/)
    // Not a document of the collection.
    const titles = JSON.stringify(
      (
        await on.call(on.as('sub-admin'), 'GET', `/api/collections/${on.collection}/documents`)
      ).json(),
    )
    expect(titles).not.toContain('AGENTS')
    expect(
      field(
        field(
          (
            await on.call(on.as('sub-admin'), 'GET', `/api/collections/${on.collection}/binding`)
          ).json(),
          'details',
        ),
        'agentFiles',
      ),
    ).toBe(true)

    const off = await setUp()
    await off.pushed('Writer|Create: Runbook')
    expect(await off.host.file('runbooks', 'docs/.mcp.json')).toBeUndefined()
    expect(await off.host.file('runbooks', 'docs/AGENTS.md')).toBeUndefined()
  })

  test('AC-G-04-2 each member’s own credential first: one without their own pushes with the binding’s, still the commit’s author', async () => {
    const { host, credential, edit, pushed } = await setUp(true)
    await edit('sub-admin', 'with the binding’s')
    await pushed('Admin|Edit: Runbook')
    expect(host.calls.filter((each) => each.includes('git-receive-pack')).at(-1)).toMatch(
      / binding$/,
    )
    await credential('sub-writer', 'writer-own')
    await edit('sub-writer', 'with her own')
    await pushed('Writer|Edit: Runbook')
    expect(host.calls.filter((each) => each.includes('git-receive-pack')).at(-1)).toMatch(
      / writer-own$/,
    )
  })

  test('a push refused loses nothing: the error kept for the binding, the version pushed with the next one once the host takes it', async () => {
    const { as, call, collection, host, edit, pushed } = await setUp()
    await pushed('Writer|Create: Runbook')
    host.refuse(true)
    await edit('sub-writer', 'while refused')
    await eventually(async () => {
      const read = await call(as('sub-admin'), 'GET', `/api/collections/${collection}/binding`)
      return typeof field(field(read.json(), 'details'), 'error') === 'string'
    }, 15_000)
    host.refuse(false)
    await edit('sub-admin', 'once taken')
    await pushed('Writer|Edit: Runbook')
    await pushed('Admin|Edit: Runbook')
    // The error cleared once the push is done, a moment after its commit reaches the host.
    await eventually(async () => {
      const read = await call(as('sub-admin'), 'GET', `/api/collections/${collection}/binding`)
      return field(field(read.json(), 'details'), 'error') === null
    }, 15_000)
  })
})
