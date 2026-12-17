import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { MODEL_SETS } from '../data/models'
import { createDebate } from '../db/createDebate'
import { finishDebate } from '../db/finishDebate'
import { getVaultByNumber } from '../db/getVaultByNumber'
import { logSpend } from '../db/logSpend'
import { migrate } from '../db/migrate'
import { saveSettingsSent } from '../db/saveSettingsSent'
import { seedVaults } from '../db/seeds/seedVaults'
import { TEST_DATABASES } from './testDatabases'

// Starts a dev debate on Vault 11 and returns its id.
async function startDebate(db: Knex) {
  await seedVaults(db)
  const vault = (await getVaultByNumber(db, 11))!
  return createDebate(db, {
    vaultId: vault.id,
    setName: 'dev',
    bots: MODEL_SETS.dev.bots,
    systemPrompt: 'The rules.',
    promptVersion: '1',
  })
}

describe.each(TEST_DATABASES)('finishDebate on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('marks the debate a draft with the time it finished', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    const id = await startDebate(db)

    // Act
    await finishDebate(db, id)

    // Assert
    const row = await db('debates').where({ id }).first()
    expect(row.status).toBe('draft')
    expect(row.finished_at).toBeTruthy()
  })

  it('totals every call for the debate, retries and failed calls included', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    const id = await startDebate(db)
    const call = {
      provider: 'anthropic' as const,
      modelId: 'claude-haiku-5-5',
      purpose: 'debate' as const,
      debateId: id,
      inputTokens: 1000,
      outputTokens: 150,
      reasoningTokens: 50,
      costUsd: 0.0002,
      succeeded: true,
    }
    await logSpend(db, call)
    await logSpend(db, { ...call, purpose: 'retry', succeeded: false })
    await logSpend(db, {
      ...call,
      provider: 'xai',
      modelId: 'grok-4.3',
      reasoningTokens: null,
      costUsd: 0.0015,
    })
    await logSpend(db, { ...call, debateId: null, costUsd: 9 }) // a ping, not this debate

    // Act
    await finishDebate(db, id)

    // Assert
    const debate = await db('debates').where({ id }).first()
    expect(debate).toMatchObject({ input_tokens: 3000, output_tokens: 550 })
    expect(debate.estimated_cost_usd).toBeCloseTo(0.0019, 6)
    const claude = await db('participants')
      .where({ debate_id: id, bot_key: 'claude' })
      .first()
    expect(claude).toMatchObject({ input_tokens: 2000, output_tokens: 400 })
    expect(claude.estimated_cost_usd).toBeCloseTo(0.0004, 6)
    const gpt = await db('participants')
      .where({ debate_id: id, bot_key: 'gpt' })
      .first()
    expect(gpt).toMatchObject({
      input_tokens: 0,
      output_tokens: 0,
      estimated_cost_usd: 0,
    })
  })

  it('keeps the settings each bot was sent', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    const id = await startDebate(db)
    const claude = await db('participants')
      .where({ debate_id: id, bot_key: 'claude' })
      .first('id')

    // Act
    await saveSettingsSent(db, claude.id, {
      model: 'claude-haiku-5-5',
      max_tokens: 4000,
    })

    // Assert
    const row = await db('participants')
      .where({ id: claude.id })
      .first('settings_sent')
    expect(JSON.parse(row.settings_sent)).toEqual({
      model: 'claude-haiku-5-5',
      max_tokens: 4000,
    })
  })
})
