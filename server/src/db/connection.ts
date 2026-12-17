import knex from 'knex'
import type { Knex } from 'knex'
import pg from 'pg'

// Postgres sends decimals (NUMERIC) and big whole numbers (BIGINT, which is what COUNT and
// SUM of whole numbers return) as text, because they can be larger than a JavaScript number.
// Ours never are: costs have a few decimal places and token counts stay far below 2^53.
// So we turn them into numbers here, once, for every query.
const NUMERIC_TYPE_ID = 1700
const BIGINT_TYPE_ID = 20
pg.types.setTypeParser(NUMERIC_TYPE_ID, (value) => Number.parseFloat(value))
pg.types.setTypeParser(BIGINT_TYPE_ID, (value) => Number.parseInt(value, 10))

// Makes a Knex connection to a Postgres database, such as Neon. The pool can shrink to
// nothing, so an idle Neon database is free to go to sleep.
export function createConnection(url: string): Knex {
  return knex({
    client: 'pg',
    connection: url,
    pool: { min: 0, max: 5 },
  })
}
