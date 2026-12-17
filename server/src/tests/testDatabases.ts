import knex from 'knex'
import type { Knex } from 'knex'
import { createConnection } from '../db/connection'

// The databases every database test runs against: a fresh in-memory SQLite database always,
// and Postgres too when TEST_DATABASE_URL is set (CI sets it; see .github/workflows/check.yml).
// Production is Postgres, and SQLite can hide differences such as numbers sent as text.
export interface TestDatabase {
  name: string
  connect: () => Promise<Knex>
}

// SQLite only checks foreign keys when asked to, once per connection.
function connectSqlite(): Promise<Knex> {
  return Promise.resolve(
    knex({
      client: 'better-sqlite3',
      connection: { filename: ':memory:' },
      useNullAsDefault: true,
      pool: {
        afterCreate: (
          connection: { pragma: (sql: string) => void },
          done: () => void,
        ) => {
          connection.pragma('foreign_keys = ON')
          done()
        },
      },
    }),
  )
}

// Empties the Postgres test database before each test, so every test starts clean.
async function connectPostgres(url: string): Promise<Knex> {
  const db = createConnection(url)
  await db.raw('DROP SCHEMA public CASCADE')
  await db.raw('CREATE SCHEMA public')
  return db
}

const postgresUrl = process.env.TEST_DATABASE_URL

export const TEST_DATABASES: TestDatabase[] = [
  { name: 'SQLite', connect: connectSqlite },
  ...(postgresUrl
    ? [{ name: 'Postgres', connect: () => connectPostgres(postgresUrl) }]
    : []),
]
