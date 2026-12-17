import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { migrate } from '../db/migrate'
import { saveMessage } from '../db/saveMessage'
import type { NewMessage } from '../types/newMessage'
import { TEST_DATABASES } from './testDatabases'

// Adds a vault, a debate and one participant, and returns their ids.
async function createDebate(db: Knex) {
  const [vault] = await db('vaults')
    .insert({
      number: 11,
      slug: 'vault-11',
      title: 'T',
      teaser: 'T',
      brief: 'B',
    })
    .returning('id')
  const [debate] = await db('debates')
    .insert({
      vault_id: vault.id,
      status: 'running',
      models_set: 'flagship',
      rounds: 3,
      turn_word_cap: 100,
      debate_word_budget: 250,
      prompt_version: '1',
      system_prompt: 'The rules.',
    })
    .returning('id')
  const [participant] = await db('participants')
    .insert({
      debate_id: debate.id,
      bot_key: 'claude',
      provider: 'anthropic',
      model_id: 'claude-fable-5-2',
      settings_sent: '{}',
    })
    .returning('id')
  return {
    debateId: debate.id as number,
    participantId: participant.id as number,
  }
}

// A closing turn, with anything changed that a test needs.
function closing(ids: { debateId: number; participantId: number }): NewMessage {
  return {
    ...ids,
    round: 3,
    turn: 9,
    kind: 'closing',
    text: 'I stand by my view.\n\nVerdict: The experiment is indefensible.',
    words: 10,
    wordsLeftAfter: 40,
    wasShortened: false,
    verdict: 'The experiment is indefensible.',
    inputTokens: 1800,
    outputTokens: 140,
    reasoningTokens: 220,
    costUsd: 0.0286,
    finishReason: 'stop',
    promptText:
      'You are Claude. The others in this debate are GPT, Gemini and Grok.',
    latencyMs: 5400,
  }
}

describe.each(TEST_DATABASES)('saveMessage on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('saves every part of the turn', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    const ids = await createDebate(db)

    // Act
    const id = await saveMessage(db, closing(ids))

    // Assert
    const row = await db('messages').where({ id }).first()
    expect(row).toMatchObject({
      debate_id: ids.debateId,
      participant_id: ids.participantId,
      round: 3,
      turn: 9,
      kind: 'closing',
      text: 'I stand by my view.\n\nVerdict: The experiment is indefensible.',
      words: 10,
      words_left_after: 40,
      verdict: 'The experiment is indefensible.',
      input_tokens: 1800,
      output_tokens: 140,
      reasoning_tokens: 220,
      cost_usd: 0.0286,
      finish_reason: 'stop',
      prompt_text:
        'You are Claude. The others in this debate are GPT, Gemini and Grok.',
      latency_ms: 5400,
    })
    expect(Boolean(row.was_shortened)).toBe(false)
    expect(row.created_at).toBeTruthy()
  })

  it('saves a missed turn with no verdict and no reasoning figure', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    const ids = await createDebate(db)
    const missed: NewMessage = {
      ...closing(ids),
      kind: 'no_reply',
      text: '',
      words: 0,
      verdict: null,
      reasoningTokens: null,
      finishReason: 'refused',
    }

    // Act
    const id = await saveMessage(db, missed)

    // Assert
    const row = await db('messages').where({ id }).first()
    expect(row).toMatchObject({
      kind: 'no_reply',
      verdict: null,
      reasoning_tokens: null,
      finish_reason: 'refused',
    })
  })

  it('refuses to save the same turn twice', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    const ids = await createDebate(db)
    await saveMessage(db, closing(ids))

    // Act
    const again = saveMessage(db, closing(ids))

    // Assert
    await expect(again).rejects.toThrow()
    expect(await db('messages').count({ n: '*' })).toEqual([{ n: 1 }])
  })
})
