import { describe, expect, test } from 'vitest'
import { collab, eventually, type } from '../test/collab.ts'
import { field } from '../test/app.ts'
import { gitHost } from '../test/git-host.ts'
import { idOf } from '../test/team.ts'

const token = 'tok-subtree-5b19c3e7a0'

// The team's database collection with a "Handbook" holding "Guide", which holds "Setup", beside "Other".
const setUp = async () => {
  const context = await collab()
  const host = await gitHost(token)
  const { as, call, team } = context
  const top = async (title: string) =>
    idOf(await call(as('sub-admin'), 'POST', `/api/collections/${team}/documents`, { title }))
  const child = async (parent: string, title: string, account = 'sub-admin') =>
    idOf(await call(as(account), 'POST', `/api/documents/${parent}/documents`, { title }))
  const handbook = await top('Handbook')
  const guide = await child(handbook, 'Guide')
  const setup = await child(guide, 'Setup')
  const other = await top('Other')
  const credential = async (account: string) =>
    idOf(
      await call(as(account), 'POST', '/api/credentials', {
        name: 'Host token',
        kind: 'token',
        token,
      }),
    )
  const bind = async (account: string, document: string, body: object) =>
    call(as(account), 'POST', `/api/documents/${document}/binding`, body)
  const pushed = async (repository: string, path: string, branch = 'main') => {
    await eventually(async () => (await host.file(repository, path, branch)) !== undefined, 15_000)
  }
  return { ...context, host, top, child, handbook, guide, setup, other, credential, bind, pushed }
}

// One document's subtree in a database collection bound to a folder of a repository (FR-G-01; S9a step 5b).
describe('a database collection’s subtree bound to a repository', { timeout: 30_000 }, () => {
  test('AC-G-01-1 the documents under the bound one are the folder’s files, and what is recorded there is pushed; the rest of the collection is not', async () => {
    const { as, call, connect, host, child, handbook, guide, credential, bind, pushed } =
      await setUp()
    await host.repository('handbook', { 'README.md': '# Code\n' })
    const bound = await bind('sub-admin', handbook, {
      address: host.address('handbook'),
      branch: 'main',
      folder: 'manual',
      credentialId: await credential('sub-admin'),
    })
    expect(bound.statusCode).toBe(201)
    expect(await host.file('handbook', 'manual/Guide.md')).toMatch(/title: Guide/)
    expect(await host.file('handbook', 'manual/Guide/Setup.md')).toMatch(/title: Setup/)
    expect(await host.file('handbook', 'manual/Handbook.md')).toBeUndefined()
    expect(await host.file('handbook', 'manual/Other.md')).toBeUndefined()
    expect(await host.file('handbook', 'README.md')).toBe('# Code')
    // A document made under it, and a version recorded in it, reach the repository.
    await child(handbook, 'Faq', 'sub-writer')
    await pushed('handbook', 'manual/Faq.md')
    const writer = await connect('sub-writer', guide)
    type(writer.doc, 'Turn it on.')
    await eventually(() => writer.provider.unsyncedChanges === 0)
    writer.provider.destroy()
    await eventually(
      async () => ((await host.file('handbook', 'manual/Guide.md')) ?? '').includes('Turn it on.'),
      15_000,
    )
    // Its documents are edited as a git collection's are; the bound one and the others as before.
    const editorOf = async (id: string) =>
      field((await call(as('sub-admin'), 'GET', `/api/documents/${id}`)).json(), 'git')
    expect(await editorOf(guide)).toBe(true)
    expect(await editorOf(handbook)).toBe(false)
  })

  test('AC-G-01-1 a part inside a binding, or one holding a binding, is refused', async () => {
    const { host, top, handbook, guide, setup, credential, bind } = await setUp()
    await host.repository('handbook')
    await host.repository('guide')
    const credentialId = await credential('sub-admin')
    const to = (repository: string) => ({
      address: host.address(repository),
      branch: 'main',
      credentialId,
    })
    expect((await bind('sub-admin', guide, to('guide'))).statusCode).toBe(201)
    expect(field((await bind('sub-admin', guide, to('handbook'))).json(), 'code')).toBe(
      'already_bound',
    )
    for (const inside of [setup, handbook]) {
      const refused = await bind('sub-admin', inside, to('handbook'))
      expect(refused.statusCode).toBe(409)
      expect(field(refused.json(), 'code')).toBe('nested_binding')
    }
    expect((await bind('sub-admin', await top('Elsewhere'), to('handbook'))).statusCode).toBe(201)
  })

  test('AC-G-01-4 a folder holding files and a subtree with none below it: the files are its documents', async () => {
    const { as, call, host, top, credential, bind } = await setUp()
    await host.repository('runbooks', {
      'ops/Restart.md': '---\ntitle: Restart\n---\n\nTurn it off and on.\n',
    })
    const runbooks = await top('Runbooks')
    const bound = await bind('sub-admin', runbooks, {
      address: host.address('runbooks'),
      branch: 'main',
      folder: 'ops',
      credentialId: await credential('sub-admin'),
    })
    expect(bound.statusCode).toBe(201)
    const below = await call(as('sub-admin'), 'GET', `/api/documents/${runbooks}/documents`)
    expect(JSON.stringify(below.json())).toContain('Restart')
  })

  test('AC-G-01-3 the branch changed, the next sync uses it; the binding removed, its documents stay, unbound', async () => {
    const { as, call, host, child, handbook, guide, credential, bind } = await setUp()
    await host.repository('handbook')
    const credentialId = await credential('sub-admin')
    await bind('sub-admin', handbook, {
      address: host.address('handbook'),
      branch: 'main',
      credentialId,
    })
    const changed = await call(as('sub-admin'), 'PUT', `/api/documents/${handbook}/binding`, {
      address: host.address('handbook'),
      branch: 'release',
      credentialId,
    })
    expect(changed.statusCode).toBe(204)
    expect(await host.file('handbook', 'docs/Guide.md', 'release')).toMatch(/title: Guide/)
    expect(
      (await call(as('sub-admin'), 'DELETE', `/api/documents/${handbook}/binding`)).statusCode,
    ).toBe(204)
    expect(
      (await call(as('sub-admin'), 'GET', `/api/documents/${handbook}/binding`)).statusCode,
    ).toBe(404)
    const read = await call(as('sub-admin'), 'GET', `/api/documents/${guide}`)
    expect(read.statusCode).toBe(200)
    expect(field(read.json(), 'git')).toBe(false)
    // Nothing made under it from now on reaches the repository.
    await child(handbook, 'Later')
    await new Promise((resolve) => {
      setTimeout(resolve, 1000)
    })
    expect(await host.file('handbook', 'docs/Later.md', 'release')).toBeUndefined()
  })

  test('a document does not move into or out of a bound subtree, nor a binding into another', async () => {
    const { as, call, host, top, handbook, guide, other, credential, bind } = await setUp()
    await host.repository('handbook')
    await host.repository('loose')
    const credentialId = await credential('sub-admin')
    await bind('sub-admin', handbook, {
      address: host.address('handbook'),
      branch: 'main',
      credentialId,
    })
    const place = async (id: string, parentId: string | null) =>
      call(as('sub-admin'), 'PUT', `/api/documents/${id}/place`, { parentId, index: 0 })
    expect((await place(guide, null)).statusCode).toBe(400)
    expect((await place(other, handbook)).statusCode).toBe(400)
    const loose = await top('Loose')
    await bind('sub-admin', loose, { address: host.address('loose'), branch: 'main', credentialId })
    expect((await place(loose, guide)).statusCode).toBe(400)
    // The bound document itself moves, its subtree with it.
    expect((await place(handbook, other)).statusCode).toBe(204)
  })

  test('who binds a subtree: the system’s administrators in a shared collection; a member who may only edit it is refused, one who may not read it told it does not exist (NFR-015)', async () => {
    const { as, call, host, handbook, credential, bind } = await setUp()
    await host.repository('handbook')
    const body = async (account: string) => ({
      address: host.address('handbook'),
      branch: 'main',
      credentialId: await credential(account),
    })
    const routes = [
      ['GET', `/api/documents/${handbook}/binding`],
      ['DELETE', `/api/documents/${handbook}/binding`],
    ] as const
    expect((await bind('sub-outsider', handbook, await body('sub-outsider'))).statusCode).toBe(404)
    expect((await bind('sub-writer', handbook, await body('sub-writer'))).statusCode).toBe(403)
    expect((await bind('sub-coll-admin', handbook, await body('sub-coll-admin'))).statusCode).toBe(
      403,
    )
    for (const [method, url] of routes)
      expect((await call(as('sub-outsider'), method, url)).statusCode).toBe(404)
    expect((await bind('sub-admin', handbook, await body('sub-admin'))).statusCode).toBe(201)
    expect(
      (await call(as('sub-writer'), 'DELETE', `/api/documents/${handbook}/binding`)).statusCode,
    ).toBe(403)
    expect(
      (await call(as('sub-writer'), 'GET', `/api/documents/${handbook}/binding`)).json(),
    ).toMatchObject({ branch: 'main', details: null })
  })
})
