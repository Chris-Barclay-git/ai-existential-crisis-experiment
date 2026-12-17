import type { Knex } from 'knex'

// Turns a database read into a getter the app can call with no arguments. With no
// database (DATABASE_URL not set) the getter fails, so its route answers with a short 502
// while the rest of the server keeps working.
export function withDatabase<T>(
  db: Knex | null,
  read: (db: Knex) => Promise<T>,
): () => Promise<T> {
  return async () => {
    if (!db) {
      throw new Error(
        'DATABASE_URL is not set, so there is no database to read.',
      )
    }
    return read(db)
  }
}
