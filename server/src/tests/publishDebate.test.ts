import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { publishDebate } from '../db/publishDebate'
import { addDebateIn } from './fakeDebate'
import { TEST_DATABASES } from './testDatabases'

const NOW = new Date('2026-12-20T03:00:00Z')

// The debate's row as saved, with its publish date as text so both databases compare alike.
async function savedRow(db: Knex, id: number) {
  const row = await db('debates').where({ id }).first()
  return {
    status: row.status,
    publishedAt: row.published_at
      ? new Date(row.published_at).toISOString()
      : null,
  }
}

describe.each(TEST_DATABASES)('publishDebate on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('publishes a flagship draft and records when', async () => {
    // Arrange
    db = await connect()
    const id = await addDebateIn(db, 'flagship', 'draft')

    // Act
    const debate = await publishDebate(db, id, () => NOW)

    // Assert
    expect(debate.status).toBe('published')
    expect(await savedRow(db, id)).toEqual({
      status: 'published',
      publishedAt: '2026-12-20T03:00:00.000Z',
    })
  })

  it('refuses a dev debate, which can never be published', async () => {
    // Arrange
    db = await connect()
    const id = await addDebateIn(db, 'dev', 'draft')

    // Act
    const act = publishDebate(db, id, () => NOW)

    // Assert
    await expect(act).rejects.toThrow(
      `Debate ${id} used the dev models, and a dev debate can never be published.`,
    )
    expect(await savedRow(db, id)).toEqual({
      status: 'draft',
      publishedAt: null,
    })
  })

  it('refuses a debate that is still running, and says how to finish it', async () => {
    // Arrange
    db = await connect()
    const id = await addDebateIn(db, 'flagship', 'running')

    // Act
    const act = publishDebate(db, id, () => NOW)

    // Assert
    await expect(act).rejects.toThrow(
      `Debate ${id} is still running. Finish it first: npm run debate -- --resume ${id}`,
    )
    expect(await savedRow(db, id)).toEqual({
      status: 'running',
      publishedAt: null,
    })
  })

  it('refuses a debate that is already published, keeping its first date', async () => {
    // Arrange
    db = await connect()
    const id = await addDebateIn(db, 'flagship', 'published')

    // Act
    const act = publishDebate(db, id, () => NOW)

    // Assert
    await expect(act).rejects.toThrow(`Debate ${id} is already published.`)
    expect(await savedRow(db, id)).toEqual({
      status: 'published',
      publishedAt: '2026-12-18T09:00:00.000Z',
    })
  })

  it('refuses a debate that does not exist', async () => {
    // Arrange
    db = await connect()
    await addDebateIn(db, 'flagship', 'draft')

    // Act
    const act = publishDebate(db, 999, () => NOW)

    // Assert
    await expect(act).rejects.toThrow('There is no debate 999.')
  })
})
