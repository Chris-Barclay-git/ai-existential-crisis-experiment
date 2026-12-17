import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { VAULTS } from '../data/vaults'
import { getVaultByNumber } from '../db/getVaultByNumber'
import { migrate } from '../db/migrate'
import { seedVaults } from '../db/seeds/seedVaults'
import { TEST_DATABASES } from './testDatabases'

describe.each(TEST_DATABASES)('getVaultByNumber on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('loads a seeded vault with its id and brief', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await seedVaults(db)

    // Act
    const vault = await getVaultByNumber(db, 81)

    // Assert
    const { brief, title } = VAULTS.find((v) => v.number === 81)!
    expect(vault).toMatchObject({ number: 81, slug: 'vault-81', title, brief })
    expect(vault?.id).toBeTypeOf('number')
  })

  it('gives null for a vault that is not in the database', async () => {
    // Arrange
    db = await connect()
    await migrate(db)

    // Act
    const vault = await getVaultByNumber(db, 11)

    // Assert
    expect(vault).toBeNull()
  })
})
