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

  it('adds every vault', async () => {
    // Arrange
    db = await connect()
    await migrate(db)

    // Act
    await seedVaults(db)

    // Assert
    const numbers = await db('vaults').orderBy('number').pluck('number')
    expect(numbers).toEqual([11, 27, 34, 81, 95, 114])
  })

  it('keeps one row per vault when it runs twice', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await seedVaults(db)

    // Act
    await seedVaults(db)

    // Assert
    const [{ count }] = await db('vaults').count({ count: '*' })
    expect(count).toBe(VAULTS.length)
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
  it('removes a vault that is no longer in the list', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await seedVaults(db)
    const withoutVault95 = VAULTS.filter((vault) => vault.number !== 95)

    // Act
    await seedVaults(db, withoutVault95)

    // Assert
    const numbers = await db('vaults').orderBy('number').pluck('number')
    expect(numbers).toEqual([11, 27, 34, 81, 114])
  })

  it('keeps a vault no longer in the list when it has a debate', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await seedVaults(db)
    const vault95 = await db('vaults').where({ number: 95 }).first()
    await db('debates').insert({
      vault_id: vault95.id,
      status: 'published',
      models_set: 'flagship',
      rounds: 3,
      turn_word_cap: 100,
      debate_word_budget: 250,
      prompt_version: 'v1',
      system_prompt: 'Rules',
    })
    const withoutVault95 = VAULTS.filter((vault) => vault.number !== 95)

    // Act
    await seedVaults(db, withoutVault95)

    // Assert
    const numbers = await db('vaults').orderBy('number').pluck('number')
    expect(numbers).toEqual([11, 27, 34, 81, 95, 114])
  })
})

describe('VAULTS', () => {
  it('lists the vaults in number order', () => {
    // Arrange
    const numbers = VAULTS.map((vault) => vault.number)

    // Act
    const sorted = [...numbers].sort((a, b) => a - b)

    // Assert
    expect(numbers).toEqual(sorted)
  })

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
    const namesAVault = briefs.filter((brief) => /vault/i.test(brief))

    // Assert
    expect(namesAVault).toEqual([])
  })

  it('never names the game or its company in a brief', () => {
    // Arrange
    const gameNames = /fallout|vault-?tec|overseer/i

    // Act
    const named = VAULTS.filter((vault) => gameNames.test(vault.brief))

    // Assert
    expect(named).toEqual([])
  })
})
