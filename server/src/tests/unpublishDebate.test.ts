import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { unpublishDebate } from '../db/unpublishDebate'
import { addDebateIn } from './fakeDebate'
import { TEST_DATABASES } from './testDatabases'

// The parts of a debate's row that unpublishing may change.
async function savedRow(db: Knex, id: number) {
  const row = await db('debates').where({ id }).first()
  return {
    status: row.status,
    featured: Boolean(row.featured),
    publishedAt: row.published_at,
  }
}

describe.each(TEST_DATABASES)('unpublishDebate on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('sets a published debate back to a draft, with no date and no longer featured', async () => {
    // Arrange
    db = await connect()
    const id = await addDebateIn(db, 'flagship', 'published', true)

    // Act
    const debate = await unpublishDebate(db, id)

    // Assert
    expect(debate).toMatchObject({ status: 'draft', featured: false })
    expect(await savedRow(db, id)).toEqual({
      status: 'draft',
      featured: false,
      publishedAt: null,
    })
  })

  it('refuses a draft or a running debate, changing nothing', async () => {
    // Arrange
    db = await connect()
    const draft = await addDebateIn(db, 'flagship', 'draft')
    const running = await addDebateIn(db, 'flagship', 'running')

    // Act
    const acts = [unpublishDebate(db, draft), unpublishDebate(db, running)]

    // Assert
    await expect(acts[0]).rejects.toThrow(
      `Debate ${draft} is already a draft, so it is not published.`,
    )
    await expect(acts[1]).rejects.toThrow(
      `Debate ${running} is still running, so it is not published.`,
    )
    expect((await savedRow(db, running)).status).toBe('running')
  })

  it('refuses a debate that does not exist', async () => {
    // Arrange
    db = await connect()
    await addDebateIn(db, 'flagship', 'published')

    // Act
    const act = unpublishDebate(db, 999)

    // Assert
    await expect(act).rejects.toThrow('There is no debate 999.')
  })
})
