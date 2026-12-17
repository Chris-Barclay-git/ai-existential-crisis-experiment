import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { getDebateSpend } from '../db/getDebateSpend'
import { logSpend } from '../db/logSpend'
import type { SpendEntry } from '../types/spendEntry'
import { startFakeDebate } from './fakeDebate'
import { TEST_DATABASES } from './testDatabases'

describe.each(TEST_DATABASES)('getDebateSpend on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('adds up only this debate’s calls', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)
    const call: SpendEntry = {
      provider: 'google',
      modelId: 'gemini-3.5-flash-lite',
      purpose: 'debate',
      debateId: debate.id,
      inputTokens: 1,
      outputTokens: 1,
      reasoningTokens: null,
      costUsd: 0.002,
      succeeded: true,
    }
    await logSpend(db, call)
    await logSpend(db, { ...call, purpose: 'retry', costUsd: 0.003 })
    await logSpend(db, { ...call, debateId: null, costUsd: 1 })

    // Act
    const spent = await getDebateSpend(db, debate.id)

    // Assert
    expect(spent).toBeCloseTo(0.005, 6)
  })

  it('gives 0 for a debate with no calls yet', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)

    // Act
    const spent = await getDebateSpend(db, debate.id)

    // Assert
    expect(spent).toBe(0)
  })
})
