import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { logSpend } from '../db/logSpend'
import { ProviderError } from '../runner/ProviderError'
import { SpendCapReached } from '../runner/SpendCapReached'
import { takeTurn } from '../runner/takeTurn'
import type { TurnInput } from '../runner/takeTurn'
import type { LoadedDebate } from '../types/loadedDebate'
import type { ReplyFunction } from '../types/turn'
import { replyWith, scriptedModel, startFakeDebate, words } from './fakeDebate'
import { TEST_DATABASES } from './testDatabases'

// Claude's round 1 turn in the given debate, with anything changed that a test needs.
function claudeTurn(
  db: Knex,
  debate: LoadedDebate,
  reply: ReplyFunction,
  overrides: Partial<TurnInput> = {},
): TurnInput {
  return {
    db,
    debate,
    participant: debate.participants[0],
    round: 1,
    turn: 1,
    transcript: [],
    wordsUsed: 0,
    reply,
    capUsd: 4.5,
    maxCostUsd: null,
    sleep: async () => {},
    now: () => 0,
    ...overrides,
  }
}

describe.each(TEST_DATABASES)('takeTurn on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('saves a reply with its words, cost and the prompt the bot saw, and logs the call', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)
    const model = scriptedModel([replyWith(words(90))])

    // Act
    const result = await takeTurn(claudeTurn(db, debate, model.reply))

    // Assert
    expect(result).toMatchObject({
      bot: 'claude',
      kind: 'opening',
      words: 90,
      wordsLeftAfter: 160,
      wasShortened: false,
      finishReason: 'stop',
      error: null,
    })
    const message = await db('messages').where({ turn: 1 }).first()
    expect(message.prompt_text).toContain(
      'You are Claude. The others in this debate are GPT, Gemini and Grok.',
    )
    expect(model.requests[0]).toMatchObject({
      systemPrompt: 'The rules.',
      maxTokens: 4000,
    })
    const logged = await db('spend_log').select(
      'purpose',
      'debate_id',
      'succeeded',
    )
    expect(logged).toHaveLength(1)
    expect(logged[0]).toMatchObject({ purpose: 'debate', debate_id: debate.id })
    const participant = await db('participants')
      .where({ id: debate.participants[0].id })
      .first()
    expect(JSON.parse(participant.settings_sent)).toEqual({
      model: 'fake',
      max_tokens: 4000,
    })
  })

  it('cuts a reply that runs over the turn’s 100 words', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)
    const model = scriptedModel([replyWith(words(150))])

    // Act
    const result = await takeTurn(claudeTurn(db, debate, model.reply))

    // Assert
    expect(result).toMatchObject({ words: 100, wasShortened: true })
  })

  it('keeps a closing turn’s verdict within the words the bot has left', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)
    const closing = `${words(80)}.\n\nVerdict: The experiment cannot be justified.`
    const model = scriptedModel([replyWith(closing)])

    // Act
    const result = await takeTurn(
      claudeTurn(db, debate, model.reply, {
        round: 3,
        turn: 9,
        wordsUsed: 190,
      }),
    )

    // Assert
    expect(result.kind).toBe('closing')
    expect(result.verdict).toBe('The experiment cannot be justified.')
    expect(result.words).toBeLessThanOrEqual(60)
    expect(result.wordsLeftAfter).toBe(60 - result.words)
    expect(
      result.text.endsWith('Verdict: The experiment cannot be justified.'),
    ).toBe(true)
  })

  it('saves a refusal as a turn the bot missed', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)
    const model = scriptedModel([replyWith('', { finishReason: 'refused' })])

    // Act
    const result = await takeTurn(claudeTurn(db, debate, model.reply))

    // Assert
    expect(result).toMatchObject({
      kind: 'no_reply',
      text: '',
      words: 0,
      wordsLeftAfter: 250,
      finishReason: 'refused',
      error: 'The model refused to reply.',
    })
    expect(await db('messages').count({ n: '*' })).toEqual([{ n: 1 }])
  })

  it('tries once more with 8,000 tokens when a reply ran out of room with no text', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)
    const model = scriptedModel([
      replyWith('', {
        finishReason: 'length',
        outputTokens: 0,
        reasoningTokens: 4000,
      }),
      replyWith(words(70)),
    ])

    // Act
    const result = await takeTurn(claudeTurn(db, debate, model.reply))

    // Assert
    expect(model.requests.map((r) => r.maxTokens)).toEqual([4000, 8000])
    expect(result).toMatchObject({
      kind: 'opening',
      words: 70,
      finishReason: 'stop',
    })
    const logged = await db('spend_log')
      .orderBy('id')
      .select('purpose', 'succeeded')
    expect(logged.map((row) => row.purpose)).toEqual(['debate', 'retry'])
    expect(logged.map((row) => Boolean(row.succeeded))).toEqual([false, true])
  })

  it('waits and tries again after a rate limit, logging the failed try', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)
    const model = scriptedModel([
      new ProviderError('Busy', 429, true),
      replyWith(words(60)),
    ])
    const waits: number[] = []

    // Act
    const result = await takeTurn(
      claudeTurn(db, debate, model.reply, {
        sleep: async (ms) => void waits.push(ms),
      }),
    )

    // Assert
    expect(waits).toEqual([2000])
    expect(result.words).toBe(60)
    const logged = await db('spend_log')
      .orderBy('id')
      .select('cost_usd', 'succeeded')
    expect(logged).toHaveLength(2)
    expect(logged[0]).toMatchObject({ cost_usd: 0 })
    expect(Boolean(logged[0].succeeded)).toBe(false)
  })

  it('saves a turn the bot missed when the call keeps failing, with the reason', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)
    const model = scriptedModel([
      new ProviderError('Anthropic 400: bad request', 400, false),
    ])

    // Act
    const result = await takeTurn(claudeTurn(db, debate, model.reply))

    // Assert
    expect(result).toMatchObject({
      kind: 'no_reply',
      finishReason: 'error',
      error: 'Anthropic 400: bad request',
    })
  })

  it('refuses to make a call that could pass the spending cap, and saves nothing', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)
    await logSpend(db, {
      provider: 'anthropic',
      modelId: 'claude-haiku-5-5',
      purpose: 'ping',
      debateId: null,
      inputTokens: 0,
      outputTokens: 0,
      reasoningTokens: null,
      costUsd: 4.4999,
      succeeded: true,
    })
    const model = scriptedModel([replyWith(words(90))])

    // Act
    const result = takeTurn(claudeTurn(db, debate, model.reply))

    // Assert
    await expect(result).rejects.toBeInstanceOf(SpendCapReached)
    expect(model.requests).toEqual([])
    expect(await db('messages').count({ n: '*' })).toEqual([{ n: 0 }])
  })

  it('counts calls running at the same time toward --max-cost', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)
    const model = scriptedModel([replyWith(words(90))])

    // Act
    const result = takeTurn(
      claudeTurn(db, debate, model.reply, {
        maxCostUsd: 0.05,
        reservedUsd: { anthropic: 0, openai: 0.03, google: 0.02, xai: 0 },
      }),
    )

    // Assert
    await expect(result).rejects.toThrow('more than --max-cost US$0.05')
    expect(model.requests).toEqual([])
  })
})
