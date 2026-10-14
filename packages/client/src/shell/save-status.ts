// What the document's bar says (FR-C-09, AC-C-09-2; NFR-030): offline, read-only and a lost right first; then
// saved only once the server has received every change made here and stored them, the clock of this client's
// changes it has stored reaching the clock of those made.
import type { SaveStatus } from '../views/editor/docbar.tsx'

export const saveStatus = ({
  lostEdit,
  connected,
  readOnly,
  unsynced,
  own,
  stored,
}: {
  readonly lostEdit: boolean
  readonly connected: boolean
  readonly readOnly: boolean
  readonly unsynced: number
  readonly own: number
  readonly stored: number
}): SaveStatus =>
  lostEdit
    ? 'no-longer-editable'
    : !connected
      ? 'offline'
      : readOnly
        ? 'read-only'
        : unsynced > 0 || own > stored
          ? 'saving'
          : 'saved'
