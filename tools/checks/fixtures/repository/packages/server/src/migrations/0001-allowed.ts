import { sql } from 'kysely'

export const up = sql.raw('create table t (id text)')
