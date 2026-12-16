import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { VAULTS } from '../data/vaults'
import { migrate } from '../db/migrate'
import { seedVaults } from '../db/seeds/seedVaults'
import { TEST_DATABASES } from './testDatabases'

describe.each(TEST_DATABASES)('seedVaults on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('adds the three vaults', async () => {
    // Arrange
    db = await connect()
    await migrate(db)

    // Act
    await seedVaults(db)

    // Assert
    const numbers = await db('vaults').orderBy('number').pluck('number')
    expect(numbers).toEqual([11, 87, 112])
  })

  it('keeps three vaults when it runs twice', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await seedVaults(db)

    // Act
    await seedVaults(db)

    // Assert
    const [{ count }] = await db('vaults').count({ count: '*' })
    expect(count).toBe(3)
  })

  it('updates a vault whose brief has changed, keeping its id', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await seedVaults(db)
    const before = await db('vaults').where({ number: 11 }).first()
    const changed = VAULTS.map((vault) =>
      vault.number === 11 ? { ...vault, brief: 'A rewritten brief.' } : vault,
    )

    // Act
    await seedVaults(db, changed)

    // Assert
    const after = await db('vaults').where({ number: 11 }).first()
    expect(after.brief).toBe('A rewritten brief.')
    expect(after.id).toBe(before.id)
  })
})

describe('VAULTS', () => {
  it('gives every vault a unique number and a matching slug', () => {
    // Arrange
    const numbers = VAULTS.map((vault) => vault.number)

    // Act
    const slugsMatch = VAULTS.every(
      (vault) => vault.slug === `vault-${vault.number}`,
    )

    // Assert
    expect(new Set(numbers).size).toBe(VAULTS.length)
    expect(slugsMatch).toBe(true)
  })

  it('never names the vault in a brief, so the bots reason from the setup alone', () => {
    // Arrange
    const briefs = VAULTS.map((vault) => vault.brief)

    // Act
    const namesAVault = briefs.some((brief) => /vault\s*\d+/i.test(brief))

    // Assert
    expect(namesAVault).toBe(false)
  })
})
