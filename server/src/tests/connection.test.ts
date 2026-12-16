import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { TEST_DATABASES } from './testDatabases'

describe.each(TEST_DATABASES)('numbers from $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('come back as numbers for decimals', async () => {
    // Arrange
    db = await connect()

    // Act
    const [row] = await db
      .select(db.raw('CAST(0.0122 AS DECIMAL(12, 6)) AS cost'))
      .from(db.raw('(SELECT 1) AS one'))

    // Assert
    expect(row.cost).toBe(0.0122)
  })

  it('come back as numbers for counts and sums of whole numbers', async () => {
    // Arrange
    db = await connect()
    const rows = db.raw('(SELECT 2 AS n UNION ALL SELECT 3 AS n) AS t')

    // Act
    const [row] = await db
      .select(db.raw('COUNT(*) AS how_many'), db.raw('SUM(n) AS total'))
      .from(rows)

    // Assert
    expect(row).toEqual({ how_many: 2, total: 5 })
  })
})
