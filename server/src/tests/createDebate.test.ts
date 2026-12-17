import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { MODEL_SETS } from '../data/models'
import { createDebate } from '../db/createDebate'
import { getVaultByNumber } from '../db/getVaultByNumber'
import { migrate } from '../db/migrate'
import { seedVaults } from '../db/seeds/seedVaults'
import { TEST_DATABASES } from './testDatabases'

describe.each(TEST_DATABASES)('createDebate on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('starts a running debate with its rules, budgets and prompt version', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await seedVaults(db)
    const vault = (await getVaultByNumber(db, 11))!

    // Act
    const id = await createDebate(db, {
      vaultId: vault.id,
      setName: 'dev',
      bots: MODEL_SETS.dev.bots,
      systemPrompt: 'The rules.',
      promptVersion: '1',
    })

    // Assert
    const row = await db('debates').where({ id }).first()
    expect(row).toMatchObject({
      vault_id: vault.id,
      status: 'running',
      models_set: 'dev',
      rounds: 3,
      turn_word_cap: 100,
      debate_word_budget: 250,
      prompt_version: '1',
      system_prompt: 'The rules.',
      finished_at: null,
    })
  })

  it('adds the four bots with their exact models and no temperature', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await seedVaults(db)
    const vault = (await getVaultByNumber(db, 11))!

    // Act
    const id = await createDebate(db, {
      vaultId: vault.id,
      setName: 'flagship',
      bots: MODEL_SETS.flagship.bots,
      systemPrompt: 'The rules.',
      promptVersion: '1',
    })

    // Assert
    const rows = await db('participants')
      .where({ debate_id: id })
      .orderBy('id')
      .select('bot_key', 'provider', 'model_id', 'temperature')
    expect(rows).toEqual([
      {
        bot_key: 'claude',
        provider: 'anthropic',
        model_id: 'claude-fable-5-2',
        temperature: null,
      },
      {
        bot_key: 'gpt',
        provider: 'openai',
        model_id: 'gpt-6.3-astra',
        temperature: null,
      },
      {
        bot_key: 'gemini',
        provider: 'google',
        model_id: 'gemini-4-carbon',
        temperature: null,
      },
      {
        bot_key: 'grok',
        provider: 'xai',
        model_id: 'grok-4.7',
        temperature: null,
      },
    ])
  })

  it('writes nothing if the vault does not exist', async () => {
    // Arrange
    db = await connect()
    await migrate(db)

    // Act
    const act = createDebate(db, {
      vaultId: 999,
      setName: 'dev',
      bots: MODEL_SETS.dev.bots,
      systemPrompt: 'The rules.',
      promptVersion: '1',
    })

    // Assert
    await expect(act).rejects.toThrow()
    expect(await db('debates').count({ n: '*' })).toEqual([{ n: 0 }])
    expect(await db('participants').count({ n: '*' })).toEqual([{ n: 0 }])
  })
})
