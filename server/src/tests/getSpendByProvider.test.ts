import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { getSpendByProvider } from '../db/getSpendByProvider'
import { logSpend } from '../db/logSpend'
import { migrate } from '../db/migrate'
import type { SpendEntry } from '../types/spendEntry'
import { TEST_DATABASES } from './testDatabases'

const PING: SpendEntry = {
  provider: 'anthropic',
  modelId: 'claude-fable-5-2',
  purpose: 'ping',
  debateId: null,
  inputTokens: 69,
  outputTokens: 228,
  reasoningTokens: 19,
  costUsd: 0.010432,
  succeeded: true,
}

describe.each(TEST_DATABASES)('getSpendByProvider on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('gives zeros for every company when nothing has been spent', async () => {
    // Arrange
    db = await connect()
    await migrate(db)

    // Act
    const spend = await getSpendByProvider(db)

    // Assert
    const zero = { costUsd: 0, calls: 0, failedCalls: 0 }
    expect(spend).toEqual({
      anthropic: zero,
      openai: zero,
      google: zero,
      xai: zero,
    })
  })

  it('adds up each company’s calls, failed ones included', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await logSpend(db, PING)
    await logSpend(db, { ...PING, costUsd: 0.03, succeeded: false })
    await logSpend(db, {
      ...PING,
      provider: 'xai',
      modelId: 'grok-4.7',
      costUsd: 0.004,
    })

    // Act
    const spend = await getSpendByProvider(db)

    // Assert
    expect(spend.anthropic.costUsd).toBeCloseTo(0.040432, 6)
    expect(spend.anthropic).toMatchObject({ calls: 2, failedCalls: 1 })
    expect(spend.xai).toEqual({ costUsd: 0.004, calls: 1, failedCalls: 0 })
    expect(spend.openai).toEqual({ costUsd: 0, calls: 0, failedCalls: 0 })
  })
})
