import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { getVaults } from '../db/getVaults'
import { migrate } from '../db/migrate'
import { seedVaults } from '../db/seeds/seedVaults'
import { addDebateIn } from './fakeDebate'
import { TEST_DATABASES } from './testDatabases'

describe.each(TEST_DATABASES)('getVaults on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('lists each vault with a debate to show, with the debate its link opens', async () => {
    // Arrange
    db = await connect()
    const id = await addDebateIn(db, 'flagship', 'published', false, 81)

    // Act
    const vaults = await getVaults(db)

    // Assert
    expect(vaults).toEqual([
      {
        kind: 'vault',
        number: 81,
        slug: 'vault-81',
        title: expect.any(String),
        teaser: expect.any(String),
        debateId: id,
      },
    ])
  })

  it('gives an empty list when nothing is published', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await seedVaults(db)

    // Act
    const vaults = await getVaults(db)

    // Assert
    expect(vaults).toEqual([])
  })

  it('lists drafts only when asked to', async () => {
    // Arrange
    db = await connect()
    const id = await addDebateIn(db, 'dev', 'draft')

    // Act
    const lists = [await getVaults(db), await getVaults(db, true)]

    // Assert
    expect(lists[0]).toEqual([])
    expect(lists[1].map((v) => v.debateId)).toEqual([id])
  })
})
