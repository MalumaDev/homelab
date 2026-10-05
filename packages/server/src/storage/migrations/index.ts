// Every migration, by name in the order they run; a released one is never changed (decision-11 point 2).
import type { Migration } from 'kysely/migration'

export const migrations: Readonly<Record<string, Migration>> = {}
