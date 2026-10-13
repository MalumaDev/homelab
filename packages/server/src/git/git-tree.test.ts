import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'
import { eventually } from '../test/collab.ts'
import { idOf, team } from '../test/team.ts'

const git = (dir: string, ...args: readonly string[]): string =>
  execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8' }).trim()

const dirs: string[] = []
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

// Every file of a directory, by its path from there.
const filesOf = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(
      (entry) => entry.isFile() && !join(entry.parentPath, entry.name).includes(join(dir, '.git')),
    )
    .map((entry) =>
      join(entry.parentPath, entry.name)
        .slice(dir.length + 1)
        .replaceAll('\\', '/'),
    )
    .toSorted()

const setUp = async () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'homelab-git-tree-'))
  dirs.push(dataDir)
  const context = await team({ HOMELAB_DATA_DIR: dataDir })
  const { as, call } = context
  const collection = idOf(
    await call(as('sub-admin'), 'POST', '/api/collections', {
      name: 'Runbooks',
      kind: 'shared',
      storage: 'git',
      roles: [{ right: 'edit', subject: { kind: 'group', name: 'editors' } }],
    }),
  )
  const repository = join(dataDir, 'repositories', collection)
  const subjects = (): string => git(repository, 'log', '--format=%s')
  // The repository once its last commit says so.
  const committed = async (subject: string) => {
    try {
      await eventually(() => subjects().split('\n')[0] === subject)
    } catch {
      // What the repository holds instead, for whoever reads the failure.
      const last = subjects().split('\n').slice(0, 3).join(' | ')
      throw new Error(`no commit "${subject}"; the last ones: ${last}`)
    }
  }
  return { ...context, collection, repository, committed, subjects }
}

// A git collection's tree in its repository (FR-B-02, AC-B-02-1; decision-25 points 5 and 6).
describe('a git collection’s tree', () => {
  test('AC-B-02-1 each change is a commit by its member, the files and their front matter as the tree is', async () => {
    const { as, call, collection, repository, committed } = await setUp()
    const writer = as('sub-writer')
    const guide = idOf(
      await call(writer, 'POST', `/api/collections/${collection}/documents`, { title: 'Guide' }),
    )
    await committed('Create: Guide')
    const child = idOf(
      await call(writer, 'POST', `/api/documents/${guide}/documents`, { title: 'Setup' }),
    )
    await committed('Create: Setup')
    expect(filesOf(repository)).toEqual(['docs/Guide.md', 'docs/Guide/Setup.md'])
    expect(git(repository, 'log', '-1', '--format=%an|%cn')).toBe('Writer|homelab')

    await call(writer, 'PUT', `/api/documents/${guide}/title`, { title: 'Handbook' })
    await committed('Rename: Handbook')
    expect(filesOf(repository)).toEqual(['docs/Handbook.md', 'docs/Handbook/Setup.md'])

    await call(writer, 'PUT', `/api/documents/${child}/tags`, { tags: ['ops'] })
    await committed('Update: Setup')
    await call(writer, 'PUT', `/api/documents/${guide}/status`, { status: 'archived' })
    await committed('Update: Handbook')
    const front = readFileSync(join(repository, 'docs', 'Handbook.md'), 'utf8')
    expect(front).toMatch(
      new RegExp(`^---\\nid: ${guide}\\ntitle: Handbook\\norder: 0\\nstatus: archived\\n`),
    )
    expect(readFileSync(join(repository, 'docs', 'Handbook', 'Setup.md'), 'utf8')).toContain(
      'tags:\n  - ops',
    )

    // In the trash the file is gone; restored, it is back (decision-25 point 6).
    await call(writer, 'PUT', `/api/documents/${child}/status`, { status: 'trashed' })
    await committed('Trash: Setup')
    expect(filesOf(repository)).toEqual(['docs/Handbook.md'])
    await call(writer, 'PUT', `/api/documents/${child}/status`, { status: 'active' })
    await committed('Create: Setup')
    expect(filesOf(repository)).toEqual(['docs/Handbook.md', 'docs/Handbook/Setup.md'])
    expect(git(repository, 'status', '--porcelain')).toBe('')
  })

  test('AC-B-02-1 cloned and read with git alone: every document there, no member identifier, permission or comment', async () => {
    const { as, call, collection, repository, committed, memberId, db } = await setUp()
    const writer = as('sub-writer')
    const guide = idOf(
      await call(writer, 'POST', `/api/collections/${collection}/documents`, { title: 'Guide' }),
    )
    await committed('Create: Guide')
    await call(writer, 'PUT', `/api/documents/${guide}/permissions`, {
      read: [{ kind: 'group', name: 'editors' }],
      edit: null,
    })
    const clone = mkdtempSync(join(tmpdir(), 'homelab-clone-'))
    dirs.push(clone)
    execFileSync('git', ['clone', '--quiet', repository, join(clone, 'copy')])
    const copy = join(clone, 'copy')
    expect(filesOf(copy)).toEqual(['docs/Guide.md'])
    const everything = `${filesOf(copy)
      .map((file) => readFileSync(join(copy, file), 'utf8'))
      .join('\n')}\n${git(copy, 'log', '--format=%an%n%ae%n%cn%n%ce%n%B')}`
    const members = await db.selectFrom('members').select('id').execute()
    for (const { id } of members) expect(everything).not.toContain(id)
    expect(everything).not.toContain(await memberId('sub-writer'))
    expect(everything).not.toMatch(/permission|editors|staff/i)
  })

  test('a document moved between a git collection and another is refused, nothing moved', async () => {
    const { as, call, collection, open } = await setUp()
    const moved = await call(as('sub-admin'), 'PUT', `/api/documents/${open}/place`, {
      parentId: null,
      index: 0,
      collectionId: collection,
    })
    expect(moved.statusCode).toBe(400)
    expect(moved.json()).toMatchObject({
      violations: [{ path: 'collectionId', code: 'other_storage' }],
    })
  })
})
