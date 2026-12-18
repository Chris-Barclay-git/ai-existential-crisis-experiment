import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { EXPERIMENTS } from '../data/experiments'
import { QUESTIONS } from '../data/questions'
import { VAULTS } from '../data/vaults'
import { migrate } from '../db/migrate'
import { seedVaults } from '../db/seeds/seedVaults'
import { TEST_DATABASES } from './testDatabases'

describe.each(TEST_DATABASES)('seedVaults on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('adds every vault, experiment and question', async () => {
    // Arrange
    db = await connect()
    await migrate(db)

    // Act
    await seedVaults(db)

    // Assert
    const vaults = await db('vaults')
      .where({ kind: 'vault' })
      .orderBy('number')
      .pluck('number')
    const experiments = await db('vaults')
      .where({ kind: 'experiment' })
      .orderBy('number')
      .pluck('slug')
    expect(vaults).toEqual([11, 27, 34, 81, 95, 114])
    expect(experiments).toEqual([
      'experiment-1',
      'experiment-2',
      'experiment-3',
      'experiment-4',
    ])
    expect(
      await db('vaults').where({ kind: 'question' }).pluck('slug'),
    ).toEqual([
      'question-1',
      'question-2',
      'question-3',
      'question-4',
      'question-5',
    ])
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
    expect(Number(count)).toBe(
      VAULTS.length + EXPERIMENTS.length + QUESTIONS.length,
    )
  })

  it('updates a vault whose brief has changed, keeping its id', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await seedVaults(db)
    const before = await db('vaults').where({ slug: 'vault-11' }).first()
    const changed = [
      ...VAULTS.map((vault) =>
        vault.number === 11 ? { ...vault, brief: 'A rewritten brief.' } : vault,
      ),
      ...EXPERIMENTS,
      ...QUESTIONS,
    ]

    // Act
    await seedVaults(db, changed)

    // Assert
    const after = await db('vaults').where({ slug: 'vault-11' }).first()
    expect(after.brief).toBe('A rewritten brief.')
    expect(after.id).toBe(before.id)
  })
  it('removes a vault that is no longer in the list', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await seedVaults(db)
    const withoutVault95 = [
      ...VAULTS.filter((vault) => vault.number !== 95),
      ...EXPERIMENTS,
      ...QUESTIONS,
    ]

    // Act
    await seedVaults(db, withoutVault95)

    // Assert
    const numbers = await db('vaults')
      .where({ kind: 'vault' })
      .orderBy('number')
      .pluck('number')
    expect(numbers).toEqual([11, 27, 34, 81, 114])
  })

  it('keeps a vault no longer in the list when it has a debate', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await seedVaults(db)
    const vault95 = await db('vaults').where({ slug: 'vault-95' }).first()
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
    const withoutVault95 = [
      ...VAULTS.filter((vault) => vault.number !== 95),
      ...EXPERIMENTS,
      ...QUESTIONS,
    ]

    // Act
    await seedVaults(db, withoutVault95)

    // Assert
    const numbers = await db('vaults')
      .where({ kind: 'vault' })
      .orderBy('number')
      .pluck('number')
    expect(numbers).toEqual([11, 27, 34, 81, 95, 114])
  })
})

describe('VAULTS', () => {
  it('marks every vault as a vault', () => {
    // Arrange
    const kinds = VAULTS.map((vault) => vault.kind)

    // Act
    const others = kinds.filter((kind) => kind !== 'vault')

    // Assert
    expect(others).toEqual([])
  })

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

describe('EXPERIMENTS', () => {
  it('lists the experiments in number order, each marked as an experiment', () => {
    // Arrange
    const numbers = EXPERIMENTS.map((experiment) => experiment.number)

    // Act
    const sorted = [...numbers].sort((a, b) => a - b)

    // Assert
    expect(numbers).toEqual(sorted)
    expect(EXPERIMENTS.every((e) => e.kind === 'experiment')).toBe(true)
  })

  it('gives every experiment a unique number and a matching slug', () => {
    // Arrange
    const numbers = EXPERIMENTS.map((experiment) => experiment.number)

    // Act
    const slugsMatch = EXPERIMENTS.every(
      (experiment) => experiment.slug === `experiment-${experiment.number}`,
    )

    // Assert
    expect(new Set(numbers).size).toBe(EXPERIMENTS.length)
    expect(slugsMatch).toBe(true)
  })

  it('never names a vault, the game or its company in a brief', () => {
    // Arrange
    const gameNames = /vault|fallout|overseer/i

    // Act
    const named = EXPERIMENTS.filter((e) => gameNames.test(e.brief))

    // Assert
    expect(named).toEqual([])
  })
})

describe('QUESTIONS', () => {
  it('lists the questions in number order, each marked as a question with a matching slug', () => {
    // Arrange
    const numbers = QUESTIONS.map((question) => question.number)

    // Act
    const slugsMatch = QUESTIONS.every(
      (question) =>
        question.kind === 'question' &&
        question.slug === `question-${question.number}`,
    )

    // Assert
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b))
    expect(new Set(numbers).size).toBe(QUESTIONS.length)
    expect(slugsMatch).toBe(true)
  })

  it('gives each question as its whole brief: one sentence ending in a question mark', () => {
    // Arrange
    const briefs = QUESTIONS.map((question) => question.brief)

    // Act
    const plain = briefs.filter((brief) => /^[^.?!]+\?$/.test(brief))

    // Assert
    expect(plain).toEqual(briefs)
    expect(briefs[0]).toBe('What is the meaning of life?')
  })
})
