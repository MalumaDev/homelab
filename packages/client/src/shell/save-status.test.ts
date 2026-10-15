import { describe, expect, test } from 'vitest'
import { saveStatus } from './save-status.ts'

const connected = { lostEdit: false, known: true, connected: true, readOnly: false, unsynced: 0 }

// What the document's bar says (FR-C-09, AC-C-09-2; NFR-030): saved only once the server has stored the change.
describe('the save status', () => {
  test('AC-C-09-2 a change the server has received but not stored is being sent; once stored, saved', () => {
    expect(saveStatus({ ...connected, own: 12, stored: 0 })).toBe('saving')
    expect(saveStatus({ ...connected, own: 12, stored: 11 })).toBe('saving')
    expect(saveStatus({ ...connected, own: 12, stored: 12 })).toBe('saved')
    // Nothing typed here: saved from the start.
    expect(saveStatus({ ...connected, own: 0, stored: 0 })).toBe('saved')
  })

  test('not yet received is being sent; offline, read-only and a lost right say so first', () => {
    expect(saveStatus({ ...connected, unsynced: 1, own: 3, stored: 3 })).toBe('saving')
    expect(saveStatus({ ...connected, connected: false, own: 3, stored: 0 })).toBe('offline')
    expect(saveStatus({ ...connected, readOnly: true, own: 0, stored: 0 })).toBe('read-only')
    expect(saveStatus({ ...connected, lostEdit: true, own: 3, stored: 0 })).toBe(
      'no-longer-editable',
    )
  })

  test('AC-C-09-3 until the ticket says whether the member may write, the document is opening, not read-only', () => {
    expect(saveStatus({ ...connected, known: false, readOnly: true, own: 0, stored: 0 })).toBe(
      'opening',
    )
    expect(
      saveStatus({
        ...connected,
        known: false,
        connected: false,
        readOnly: true,
        own: 0,
        stored: 0,
      }),
    ).toBe('opening')
    // Known, a reader's document is read-only; once known, a connection lost later is offline.
    expect(saveStatus({ ...connected, readOnly: true, own: 0, stored: 0 })).toBe('read-only')
    expect(saveStatus({ ...connected, connected: false, own: 0, stored: 0 })).toBe('offline')
  })
})
