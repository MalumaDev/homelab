import { describe, expect, test } from 'vitest'
import { collab, eventually, type } from '../test/collab.ts'
import { field } from '../test/app.ts'
import { gitCollection, temporary } from '../test/git.ts'
import { gitHost } from '../test/git-host.ts'
import { idOf } from '../test/team.ts'

const token = 'tok-push-3a7e10c4f2'

// A git collection bound to an empty repository, with its administrator's token; `perMember` as asked.
const setUp = async (perMember = false) => {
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
