// The data directory holds every collection's content, history and attachments, the database and, from S9, the
// key of the credentials (decision-3 point 5): the system's permissions do not reach a disk, so only the user
// the server runs as may read or write it (AC-NFR-014-2). Everything the server creates is made so by its
// mask; the directory itself is brought back to that if it was opened.
import { chmod, mkdir, stat } from 'node:fs/promises'

export const secureDataDir = async (dir: string): Promise<{ readonly tightened: boolean }> => {
  process.umask(0o077)
  await mkdir(dir, { recursive: true, mode: 0o700 })
  // ponytail: POSIX modes only; Windows, where the server is not deployed (decision-8), has none to tighten.
  if (process.platform === 'win32') return { tightened: false }
  const open = ((await stat(dir)).mode & 0o077) !== 0
  if (open) await chmod(dir, 0o700)
  return { tightened: open }
}
