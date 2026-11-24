import { describe, expect, test } from 'vitest'
import { rightsAt, type Grant, type Place, type Who } from './rights.ts'

const everyone = (right: Grant['right']): Grant => ({ right, subject: { kind: 'everyone' } })
const group = (right: Grant['right'], name: string): Grant => ({
  right,
  subject: { kind: 'group', name },
})
const member = (right: Grant['right'], id: string): Grant => ({
  right,
  subject: { kind: 'member', id },
})

const ada: Who = { id: 'ada', groups: ['support'], isAdmin: false }
const grace: Who = { id: 'grace', groups: ['editors'], isAdmin: false }
const admin: Who = { id: 'root', groups: ['admins'], isAdmin: true }

const shared = (grants: readonly Grant[], ...ancestors: readonly (readonly Grant[])[]): Place => ({
  collection: { id: 'c', kind: 'shared', ownerId: null, grants },
  documents: ancestors.map((own) => ({ grants: own })),
})

describe('the access rule', () => {
  test('AC-A-07-1 every member reads and one group edits: a member outside the group reads and does not edit', () => {
    const place = shared([everyone('read'), group('edit', 'editors')], [])
    expect(rightsAt(ada, place)).toEqual({ read: true, edit: false, administer: false })
    expect(rightsAt(grace, place)).toEqual({ read: true, edit: true, administer: false })
  })

  test('AC-A-08-1 a document that sets nothing inherits a folder that lets only one group read', () => {
    const place = shared([everyone('read')], [group('read', 'editors')], [])
    expect(rightsAt(ada, place).read).toBe(false)
    expect(rightsAt(grace, place).read).toBe(true)
  })

  test('AC-A-09-2 a member a document lets read is refused when an ancestor does not let them', () => {
    const place = shared([everyone('read')], [group('read', 'editors')], [member('read', 'ada')])
    expect(rightsAt(ada, place).read).toBe(false)
  })

  test('AC-A-10-1 a member who may only read may not save a change (commenting comes with S5)', () => {
    const place = shared([everyone('read')], [])
    expect(rightsAt(ada, place)).toMatchObject({ read: true, edit: false })
  })

  test('editing includes reading where a document names its editors but not its readers (FR-A-10)', () => {
    const place = shared([everyone('edit')], [group('read', 'support'), group('edit', 'editors')])
    expect(rightsAt(grace, place)).toMatchObject({ read: true, edit: true })
    expect(rightsAt(ada, place)).toMatchObject({ read: true, edit: false })
  })

  test('a document never gives more than its parent: an editor named below a read-only folder only reads', () => {
    const place = shared(
      [everyone('read'), group('edit', 'editors')],
      [group('edit', 'support')],
      [member('edit', 'grace')],
    )
    expect(rightsAt(grace, place).edit).toBe(false)
    expect(rightsAt(ada, place).edit).toBe(false)
  })

  test('a collection administrator reads, edits and administers every document of their collection', () => {
    const place = shared([everyone('read'), member('admin', 'ada')], [group('read', 'editors')])
    expect(rightsAt(ada, place)).toEqual({ read: true, edit: true, administer: true })
  })

  test('AC-A-06-1 a system administrator reads and edits a shared document that names neither them nor their groups', () => {
    const place = shared([group('read', 'editors')], [member('read', 'grace')])
    expect(rightsAt(admin, place)).toEqual({ read: true, edit: true, administer: true })
  })

  test('a personal collection: its owner may do everything, anyone else nothing, administrators included (FR-A-06)', () => {
    const place: Place = {
      collection: { id: 'c', kind: 'personal', ownerId: 'ada', grants: [] },
      documents: [{ grants: [] }],
    }
    expect(rightsAt(ada, place)).toEqual({ read: true, edit: true, administer: true })
    expect(rightsAt(grace, place)).toEqual({ read: false, edit: false, administer: false })
    expect(rightsAt(admin, place)).toEqual({ read: false, edit: false, administer: false })
  })

  test('a member a collection names nowhere may do nothing in it', () => {
    expect(rightsAt(ada, shared([group('read', 'editors')], []))).toEqual({
      read: false,
      edit: false,
      administer: false,
    })
  })
})
