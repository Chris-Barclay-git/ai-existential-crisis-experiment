import type { Knex } from 'knex'
import { migrationSource } from './migrationSource'

// Brings the database up to date by running every migration it hasn't run yet.
export async function migrate(db: Knex) {
  await db.migrate.latest({ migrationSource })
}
