import { createHmac } from 'node:crypto'
import { describe, expect, test } from 'vitest'
import * as Y from 'yjs'
import { field } from '../test/app.ts'
import { collab, eventually, holds, type } from '../test/collab.ts'
import { gitCollection, temporary } from '../test/git.ts'
import { gitHost } from '../test/git-host.ts'
import { idOf } from '../test/team.ts'

const token = 'tok-pull-91b2c7d0e4'

// A git collection bound to an empty repository, a document in it pushed with two paragraphs.
const setUp = async () => {
  const dataDir = temporary('homelab-pull-')
  const context = await collab({ HOMELAB_DATA_DIR: dataDir })
  const found = await gitCollection(context, dataDir)
  const host = await gitHost(token)
  await host.repository('runbooks')
  const { as, call, server } = context
  const credentialId = idOf(
    await call(as('sub-admin'), 'POST', '/api/credentials', {
      name: 'Token',
      kind: 'token',
      token,
    }),
  )
  const bound = await call(
    as('sub-admin'),
    'POST',
    `/api/collections/${found.collection}/binding`,
    {
      address: host.address('runbooks'),
      branch: 'main',
      credentialId,
    },
  )
  expect(bound.statusCode).toBe(201)
  const binding = String(field(bound.json(), 'id'))
  const secret = String(field(bound.json(), 'hookSecret'))
  const runbook = idOf(
    await call(as('sub-writer'), 'POST', `/api/collections/${found.collection}/documents`, {
      title: 'Runbook',
    }),
  )
  const first = await context.connect('sub-writer', runbook)
  type(first.doc, 'Restart the service now.')
  type(first.doc, 'Check the logs.')
  await eventually(() => first.provider.unsyncedChanges === 0)
  first.provider.destroy()
  const onHost = async () => (await host.file('runbooks', 'docs/Runbook.md')) ?? ''
  await eventually(async () => (await onHost()).includes('Check the logs.'), 15_000)
  // A change made in the repository, outside the system.
  const outside = async (change: (text: string) => string) => {
    await host.commit('runbooks', { 'docs/Runbook.md': `${change(await onHost())}\n` })
  }
  const hook = async (
    headers: Readonly<Record<string, string>>,
    payload = '{"ref":"refs/heads/main"}',
  ) =>
    server.inject({
      method: 'POST',
      url: `/api/git/hooks/${binding}`,
      headers: { 'content-type': 'application/json', ...headers },
      payload,
    })
  const signed = (payload: string, key = secret) =>
    `sha256=${createHmac('sha256', key).update(payload).digest('hex')}`
  const check = async (account: string) =>
    call(as(account), 'POST', `/api/collections/${found.collection}/binding/check`)
  const body = async () =>
    String(field((await call(as('sub-writer'), 'GET', `/api/documents/${runbook}`)).json(), 'body'))
  return { ...context, ...found, host, runbook, outside, hook, signed, check, body, onHost, secret }
}

// Changes made in the repository brought in (FR-G-03; decision-28 point 8): on the git host's call, authenticated
// by the binding's secret, and on a reader's request, one check at a time and one a minute at most.
describe('changes brought in from the bound repository', { timeout: 40_000 }, () => {
  test('AC-G-03-1 the git host calls with the binding’s secret: the change is in the system; with a wrong one, refused and nothing changes', async () => {
    const { hook, signed, outside, body } = await setUp()
    await outside((text) => text.replace('Check the logs.', 'Check the logs twice.'))
    const payload = '{"ref":"refs/heads/main"}'
    const wrong = await hook({ 'x-hub-signature-256': signed(payload, 'not-the-secret') }, payload)
    expect(wrong.statusCode).toBe(401)
    expect((await hook({ 'x-gitlab-token': 'not-the-secret' })).statusCode).toBe(401)
    expect((await hook({})).statusCode).toBe(401)
    expect(await body()).not.toContain('twice')
    const called = await hook({ 'x-hub-signature-256': signed(payload) }, payload)
    expect(called.statusCode).toBe(202)
    await eventually(async () => (await body()).includes('Check the logs twice.'), 15_000)
  })

  test('AC-G-03-1 GitLab’s secret token in its header is the binding’s secret too', async () => {
    const { hook, outside, body, secret } = await setUp()
    await outside((text) => text.replace('Check the logs.', 'Check the logs at noon.'))
    expect((await hook({ 'x-gitlab-token': secret })).statusCode).toBe(202)
    await eventually(async () => (await body()).includes('Check the logs at noon.'), 15_000)
  })

  test('AC-G-03-2 a local change not yet in the repository and a repository change to the same lines: both kept, in the history, the member told', async () => {
    const { as, call, connect, runbook, outside, check, host } = await setUp()
    const writer = await connect('sub-writer', runbook)
    const first = writer.doc.getXmlFragment('default').get(0)
    if (!(first instanceof Y.XmlElement)) throw new Error('no paragraph')
    const words = first.get(0)
    if (!(words instanceof Y.XmlText)) throw new Error('no text')
    words.delete(20, 4)
    words.insert(20, 'today.')
    await eventually(() => writer.provider.unsyncedChanges === 0)
    await outside((text) =>
      text
        .replace('Restart the service now.', 'Restart the service tomorrow.')
        .replace('Check the logs.', 'Check the logs twice.'),
    )
    expect((await check('sub-writer')).statusCode).toBe(204)
    await eventually(() => holds(writer.doc, 'Check the logs twice.'))
    expect(holds(writer.doc, 'Restart the service today.')).toBe(true)
    expect(holds(writer.doc, 'Restart the service tomorrow.')).toBe(true)
    await eventually(() => writer.told.some((message) => message.includes('outside-change')))
    const overlaps = await call(as('sub-writer'), 'GET', `/api/documents/${runbook}/overlaps`)
    expect(field(overlaps.json(), 'overlaps')).toHaveLength(1)
    // The repository's commit and the system's both in the branch's history.
    await eventually(
      async () => (await host.log('runbooks')).includes('Join the repository’s branch'),
      15_000,
    )
    expect(await host.log('runbooks')).toContain('Someone|Outside')
  })

  test('AC-G-03-3 a check asked within a minute of the last starts none and says when to ask again; two at once run one', async () => {
    const { check, host } = await setUp()
    // A check reads the branch twice: `ls-remote`, then `fetch`.
    const fetches = () =>
      host.calls.filter((each) => each.includes('info/refs?service=git-upload-pack')).length
    const before = fetches()
    const [one, two] = await Promise.all([check('sub-admin'), check('sub-writer')])
    expect([one.statusCode, two.statusCode]).toEqual([204, 204])
    const after = fetches()
    expect(after - before).toBe(2)
    const soon = await check('sub-writer')
    expect(soon.statusCode).toBe(429)
    expect(field(soon.json(), 'code')).toBe('check_too_soon')
    const wait = Number(field(field(field(soon.json(), 'violations'), '0'), 'limit'))
    expect(wait).toBeGreaterThan(0)
    expect(wait).toBeLessThanOrEqual(60)
    expect(fetches()).toBe(after)
  })

  test('a check is for whoever may read the collection only', async () => {
    const { check } = await setUp()
    expect((await check('sub-outsider')).statusCode).toBe(404)
  })
})
