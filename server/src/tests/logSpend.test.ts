import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { logSpend } from '../db/logSpend'
import { migrate } from '../db/migrate'
import type { SpendEntry } from '../types/spendEntry'
import { TEST_DATABASES } from './testDatabases'

const PING: SpendEntry = {
  provider: 'anthropic',
  modelId: 'claude-fable-5-2',
  purpose: 'ping',
  debateId: null,
  inputTokens: 60,
  outputTokens: 190,
  reasoningTokens: 300,
  costUsd: 0.02008,
  succeeded: true,
}

describe.each(TEST_DATABASES)('logSpend on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('writes one row with every figure', async () => {
    // Arrange
    db = await connect()
    await migrate(db)

    // Act
    const id = await logSpend(db, PING)

    // Assert
    const row = await db('spend_log').where({ id }).first()
    expect(row).toMatchObject({
      provider: 'anthropic',
      model_id: 'claude-fable-5-2',
      purpose: 'ping',
      debate_id: null,
      input_tokens: 60,
      output_tokens: 190,
      reasoning_tokens: 300,
      cost_usd: 0.02008,
    })
    expect(Boolean(row.succeeded)).toBe(true)
  })

  it('logs a failed call as not succeeded', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    const failed = {
      ...PING,
      inputTokens: 0,
      outputTokens: 0,
      reasoningTokens: null,
      costUsd: 0,
      succeeded: false,
    }

    // Act
    const id = await logSpend(db, failed)

    // Assert
    const row = await db('spend_log').where({ id }).first()
    expect(Boolean(row.succeeded)).toBe(false)
    expect(row.reasoning_tokens).toBeNull()
  })

  it('stamps each row with the time it was written', async () => {
    // Arrange
    db = await connect()
    await migrate(db)

    // Act
    const id = await logSpend(db, PING)

    // Assert
    const row = await db('spend_log').where({ id }).first()
    expect(row.created_at).toBeTruthy()
  })
})
