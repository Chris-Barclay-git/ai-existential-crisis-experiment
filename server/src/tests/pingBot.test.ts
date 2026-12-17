import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { migrate } from '../db/migrate'
import { PING_USER_PROMPT, pingBot } from '../runner/pingBot'
import { ProviderError } from '../runner/ProviderError'
import type { BotModel } from '../types/models'
import type { ReplyFunction, TurnRequest } from '../types/turn'
import { TEST_DATABASES } from './testDatabases'

const FABLE: BotModel = { provider: 'anthropic', modelId: 'claude-fable-5-2' }

// A fake clock that moves on 2.5 seconds each time it is read.
function fakeClock() {
  let time = 1_000_000
  return () => {
    time += 2500
    return time
  }
}

// A fake model that records what it was asked and gives a fixed reply.
function fakeReply(sent: TurnRequest[]): ReplyFunction {
  return async (request) => {
    sent.push(request)
    return {
      text: 'A word budget limits how much each bot may say.',
      inputTokens: 60,
      outputTokens: 190,
      reasoningTokens: 300,
      finishReason: 'stop',
      settingsSent: { model: 'claude-fable-5-2' },
    }
  }
}

describe.each(TEST_DATABASES)('pingBot on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('sends the test prompt with the shared token ceiling', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    const sent: TurnRequest[] = []

    // Act
    await pingBot(db, 'claude', FABLE, fakeReply(sent), fakeClock())

    // Assert
    expect(sent).toHaveLength(1)
    expect(sent[0]).toMatchObject({
      userPrompt: PING_USER_PROMPT,
      maxTokens: 4000,
    })
  })

  it('returns the reply with its words, cost and time taken', async () => {
    // Arrange
    db = await connect()
    await migrate(db)

    // Act
    const result = await pingBot(
      db,
      'claude',
      FABLE,
      fakeReply([]),
      fakeClock(),
    )

    // Assert
    expect(result).toMatchObject({
      bot: 'claude',
      modelId: 'claude-fable-5-2',
      error: null,
      words: 10,
      latencyMs: 2500,
    })
    expect(result.costUsd).toBeCloseTo((60 * 8 + 490 * 40) / 1_000_000, 10)
  })

  it('logs the ping in spend_log', async () => {
    // Arrange
    db = await connect()
    await migrate(db)

    // Act
    const result = await pingBot(
      db,
      'claude',
      FABLE,
      fakeReply([]),
      fakeClock(),
    )

    // Assert
    const row = await db('spend_log').where({ id: result.spendLogId }).first()
    expect(row).toMatchObject({
      provider: 'anthropic',
      model_id: 'claude-fable-5-2',
      purpose: 'ping',
      input_tokens: 60,
      output_tokens: 190,
      reasoning_tokens: 300,
    })
    expect(Boolean(row.succeeded)).toBe(true)
  })

  it('still logs a ping whose call fails, and reports why', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    const failing: ReplyFunction = async () => {
      throw new ProviderError('Anthropic 401: invalid x-api-key', 401, false)
    }

    // Act
    const result = await pingBot(db, 'claude', FABLE, failing, fakeClock())

    // Assert
    expect(result).toMatchObject({
      reply: null,
      error: 'Anthropic 401: invalid x-api-key',
      costUsd: 0,
    })
    const rows = await db('spend_log').select('succeeded')
    expect(rows).toHaveLength(1)
    expect(Boolean(rows[0].succeeded)).toBe(false)
  })

  it('logs a reply that ran out of room as not succeeded', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    const cutOff: ReplyFunction = async () => ({
      text: '',
      inputTokens: 60,
      outputTokens: 0,
      reasoningTokens: 1500,
      finishReason: 'length',
      settingsSent: {},
    })

    // Act
    const result = await pingBot(db, 'claude', FABLE, cutOff, fakeClock())

    // Assert
    const row = await db('spend_log').where({ id: result.spendLogId }).first()
    expect(Boolean(row.succeeded)).toBe(false)
    expect(result.costUsd).toBeGreaterThan(0)
  })

  it('refuses a model with no price, before calling it', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    const sent: TurnRequest[] = []
    const unpriced: BotModel = {
      provider: 'anthropic',
      modelId: 'claude-unknown',
    }

    // Act
    const act = pingBot(db, 'claude', unpriced, fakeReply(sent), fakeClock())

    // Assert
    await expect(act).rejects.toThrow('No price for claude-unknown')
    expect(sent).toEqual([])
  })
})
