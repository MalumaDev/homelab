// Every migration, by name in the order they run; a released one is never changed (decision-11 point 2).
import type { Migration } from 'kysely/migration'
import { audit } from './0001-audit.ts'

export const migrations: Readonly<Record<string, Migration>> = {
  '0001-audit': audit,
}
