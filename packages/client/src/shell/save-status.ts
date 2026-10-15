// What the document's bar says (FR-C-09, AC-C-09-2, AC-C-09-3; NFR-030): a lost right first; opening until the
// ticket says whether the member may write, never read-only meanwhile; then offline and read-only; then
// saved only once the server has received every change made here and stored them, the clock of this client's
// changes it has stored reaching the clock of those made.
import type { SaveStatus } from '../views/editor/docbar.tsx'

export const saveStatus = ({
  lostEdit,
  known,
  connected,
  readOnly,
  unsynced,
  own,
  stored,
}: {
  readonly lostEdit: boolean
  // Whether a ticket has said if the member may write.
  readonly known: boolean
  readonly connected: boolean
  readonly readOnly: boolean
  readonly unsynced: number
  readonly own: number
  readonly stored: number
}): SaveStatus =>
  lostEdit
    ? 'no-longer-editable'
    : !known
      ? 'opening'
      : !connected
        ? 'offline'
        : readOnly
          ? 'read-only'
          : unsynced > 0 || own > stored
            ? 'saving'
            : 'saved'
