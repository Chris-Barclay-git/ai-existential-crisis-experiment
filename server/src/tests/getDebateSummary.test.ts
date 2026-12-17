import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { getDebateSummary } from '../db/getDebateSummary'
import { addDebateIn } from './fakeDebate'
import { TEST_DATABASES } from './testDatabases'

describe.each(TEST_DATABASES)('getDebateSummary on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('gives back the vault, status, model set, featured flag and prompt version', async () => {
    // Arrange
    db = await connect()
    const id = await addDebateIn(db, 'flagship', 'published', true)

    // Act
    const summary = await getDebateSummary(db, id)

    // Assert
    expect(summary).toEqual({
      id,
      vaultKind: 'vault',
      vaultNumber: 11,
      status: 'published',
      setName: 'flagship',
      featured: true,
      promptVersion: '2',
    })
  })

  it('gives back null for a debate that does not exist', async () => {
    // Arrange
    db = await connect()
    await addDebateIn(db, 'dev', 'draft')

    // Act
    const summary = await getDebateSummary(db, 999)

    // Assert
    expect(summary).toBeNull()
  })
})
