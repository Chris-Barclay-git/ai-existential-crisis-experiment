import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { featureDebate } from '../db/featureDebate'
import { addDebateIn } from './fakeDebate'
import { TEST_DATABASES } from './testDatabases'

// The ids of every featured debate.
async function featuredIds(db: Knex): Promise<number[]> {
  const rows = await db('debates').where({ featured: true }).orderBy('id')
  return rows.map((row) => row.id)
}

describe.each(TEST_DATABASES)('featureDebate on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('features a published debate and unfeatures the one before it', async () => {
    // Arrange
    db = await connect()
    await addDebateIn(db, 'flagship', 'published', true) // featured until now
    const id = await addDebateIn(db, 'flagship', 'published')

    // Act
    const debate = await featureDebate(db, id)

    // Assert
    expect(debate.featured).toBe(true)
    expect(await featuredIds(db)).toEqual([id])
  })

  it('keeps a debate featured when it is featured again', async () => {
    // Arrange
    db = await connect()
    const id = await addDebateIn(db, 'flagship', 'published', true)

    // Act
    await featureDebate(db, id)

    // Assert
    expect(await featuredIds(db)).toEqual([id])
  })

  it('refuses a draft or a running debate, leaving the featured one as it was', async () => {
    // Arrange
    db = await connect()
    const featured = await addDebateIn(db, 'flagship', 'published', true)
    const draft = await addDebateIn(db, 'flagship', 'draft')
    const running = await addDebateIn(db, 'flagship', 'running')

    // Act
    const acts = [featureDebate(db, draft), featureDebate(db, running)]

    // Assert
    await expect(acts[0]).rejects.toThrow(
      `Debate ${draft} is a draft. Only a published debate can be featured: publish it first.`,
    )
    await expect(acts[1]).rejects.toThrow(
      `Debate ${running} is still running. Only a published debate can be featured`,
    )
    expect(await featuredIds(db)).toEqual([featured])
  })

  it('refuses a debate that does not exist', async () => {
    // Arrange
    db = await connect()
    await addDebateIn(db, 'flagship', 'published')

    // Act
    const act = featureDebate(db, 999)

    // Assert
    await expect(act).rejects.toThrow('There is no debate 999.')
  })
})
