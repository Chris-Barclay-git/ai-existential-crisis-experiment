import { describe, it, expect } from 'vitest'
import knex from 'knex'
import { withDatabase } from '../lib/withDatabase'

describe('withDatabase', () => {
  it('calls the read with the database', async () => {
    // Arrange
    const db = knex({
      client: 'better-sqlite3',
      connection: { filename: ':memory:' },
      useNullAsDefault: true,
    })
    const getter = withDatabase(db, async (database) => database === db)

    // Act
    const sawDatabase = await getter()

    // Assert
    expect(sawDatabase).toBe(true)
    await db.destroy()
  })

  it('fails, without calling the read, when there is no database', async () => {
    // Arrange
    let called = false
    const getter = withDatabase(null, async () => {
      called = true
    })

    // Act
    const act = getter()

    // Assert
    await expect(act).rejects.toThrow('DATABASE_URL is not set')
    expect(called).toBe(false)
  })
})
