import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { MODEL_SETS } from '../data/models'
import { VAULTS } from '../data/vaults'
import { createDebate } from '../db/createDebate'
import { getVaultByNumber } from '../db/getVaultByNumber'
import { loadDebate } from '../db/loadDebate'
import { migrate } from '../db/migrate'
import { saveMessage } from '../db/saveMessage'
import { seedVaults } from '../db/seeds/seedVaults'
import type { NewMessage } from '../types/newMessage'
import { TEST_DATABASES } from './testDatabases'

// Starts a dev debate on the given vault and returns its id.
async function startDebate(db: Knex, vaultNumber: number) {
  const vault = (await getVaultByNumber(db, vaultNumber))!
  return createDebate(db, {
    vaultId: vault.id,
    setName: 'dev',
    bots: MODEL_SETS.dev.bots,
    systemPrompt: 'The rules.',
    promptVersion: '1',
  })
}

// Saves one turn for a bot of the given debate.
async function saveTurn(
  db: Knex,
  debateId: number,
  bot: string,
  turn: number,
  text: string,
) {
  const participant = await db('participants')
    .where({ debate_id: debateId, bot_key: bot })
    .first('id')
  const message: NewMessage = {
    debateId,
    participantId: participant.id,
    round: 1,
    turn,
    kind: 'opening',
    text,
    words: text.split(' ').length,
    wordsLeftAfter: 250 - text.split(' ').length,
    wasShortened: false,
    verdict: null,
    inputTokens: 1,
    outputTokens: 1,
    reasoningTokens: null,
    costUsd: 0,
    finishReason: 'stop',
    promptText: 'p',
    latencyMs: 1,
  }
  await saveMessage(db, message)
}

describe.each(TEST_DATABASES)('loadDebate on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('loads the debate with its brief, rules and bots in their standard order', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await seedVaults(db)
    const id = await startDebate(db, 81)

    // Act
    const debate = await loadDebate(db, id)

    // Assert
    expect(debate).toMatchObject({
      id,
      status: 'running',
      setName: 'dev',
      vaultNumber: 81,
      brief: VAULTS.find((v) => v.number === 81)!.brief,
      systemPrompt: 'The rules.',
      promptVersion: '1',
      turns: [],
    })
    expect(debate!.participants.map((p) => [p.bot, p.modelId])).toEqual([
      ['claude', 'claude-haiku-5-5'],
      ['gpt', 'gpt-6-luna'],
      ['gemini', 'gemini-3.5-flash-lite'],
      ['grok', 'grok-4.3'],
    ])
  })

  it('loads saved turns in turn order, whatever order they were saved in', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await seedVaults(db)
    const id = await startDebate(db, 11)
    await saveTurn(db, id, 'grok', 4, 'Grok speaks fourth.')
    await saveTurn(db, id, 'claude', 1, 'Claude speaks first.')

    // Act
    const debate = await loadDebate(db, id)

    // Assert
    expect(debate!.turns).toEqual([
      {
        round: 1,
        turn: 1,
        bot: 'claude',
        kind: 'opening',
        text: 'Claude speaks first.',
        words: 3,
      },
      {
        round: 1,
        turn: 4,
        bot: 'grok',
        kind: 'opening',
        text: 'Grok speaks fourth.',
        words: 3,
      },
    ])
  })

  it('loads only this debate’s turns, never another’s', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await seedVaults(db)
    const first = await startDebate(db, 11)
    const second = await startDebate(db, 95)
    await saveTurn(db, first, 'claude', 1, 'Only in the first debate.')

    // Act
    const debate = await loadDebate(db, second)

    // Assert
    expect(debate!.turns).toEqual([])
  })

  it('gives null for a debate that does not exist', async () => {
    // Arrange
    db = await connect()
    await migrate(db)

    // Act
    const debate = await loadDebate(db, 42)

    // Assert
    expect(debate).toBeNull()
  })
})
