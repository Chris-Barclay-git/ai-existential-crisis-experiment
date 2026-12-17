import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { getVaultDebate } from '../db/getVaultDebate'
import { publishDebate } from '../db/publishDebate'
import { addDebateIn, playFakeDebate } from './fakeDebate'
import { TEST_DATABASES } from './testDatabases'

// Adds a flagship debate on a vault, plays it with fake bots and publishes it at a time.
async function publishedDebate(db: Knex, vaultNumber: number, iso: string) {
  const id = await addDebateIn(db, 'flagship', 'running', false, vaultNumber)
  await playFakeDebate(db, id)
  await publishDebate(db, id, () => new Date(iso))
  return id
}

describe.each(TEST_DATABASES)('getVaultDebate on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it("gives the vault's newest published debate, by its slug", async () => {
    // Arrange
    db = await connect()
    await publishedDebate(db, 11, '2026-12-20T00:00:00Z')
    const newer = await publishedDebate(db, 11, '2026-12-21T00:00:00Z')
    await publishedDebate(db, 81, '2026-12-22T00:00:00Z')

    // Act
    const view = await getVaultDebate(db, 'vault-11')

    // Assert
    expect(view?.debate.id).toBe(newer)
    expect(view?.messages).toHaveLength(12)
  })

  it("gives an experiment's debate by its slug, with the experiment's kind", async () => {
    // Arrange
    db = await connect()
    const id = await addDebateIn(
      db,
      'flagship',
      'running',
      false,
      1,
      'experiment',
    )
    await playFakeDebate(db, id)
    await publishDebate(db, id, () => new Date('2026-12-20T00:00:00Z'))

    // Act
    const view = await getVaultDebate(db, 'experiment-1')

    // Assert
    expect(view?.debate.id).toBe(id)
    expect(view?.vault).toMatchObject({ kind: 'experiment', number: 1 })
  })

  it('gives null for an unknown vault, or one with nothing published', async () => {
    // Arrange
    db = await connect()
    await publishedDebate(db, 11, '2026-12-20T00:00:00Z')
    await addDebateIn(db, 'flagship', 'draft', false, 95)

    // Act
    const views = [
      await getVaultDebate(db, 'vault-404'),
      await getVaultDebate(db, 'vault-95'),
    ]

    // Assert
    expect(views).toEqual([null, null])
  })
})
