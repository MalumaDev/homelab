// A data directory rebuilt from a backup on a clean server (NFR-031): `node packages/server/src/storage/restore-command.ts
// <backup directory> [<data directory>]`, the data directory `HOMELAB_DATA_DIR` unless given; with the server
// stopped. In the container: `docker compose run --rm homelab node packages/server/src/storage/restore-command.ts
// /backups/homelab-<time>`. Then start the server: a backup from an earlier release is migrated as any upgrade is.
import { RestoreRefused, restoreBackup } from './restore.ts'

const [from, into = process.env['HOMELAB_DATA_DIR']] = process.argv.slice(2)
if (from === undefined || into === undefined || into === '') {
  console.error(
    'usage: restore-command.ts <backup directory> [<data directory>] (or HOMELAB_DATA_DIR)',
  )
  process.exit(1)
}
const started = performance.now()
try {
  const release = await restoreBackup(from, into)
  console.info(
    `restored ${from} (release ${release}) into ${into} in ${String(Math.round((performance.now() - started) / 1000))} s`,
  )
} catch (error: unknown) {
  if (!(error instanceof RestoreRefused)) throw error
  console.error(error.message)
  process.exit(1)
}
