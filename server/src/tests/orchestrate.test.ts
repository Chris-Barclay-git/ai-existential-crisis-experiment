import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { BOT_KEYS, BOT_NAMES } from '../data/models'
import { orchestrate } from '../runner/orchestrate'
import type { OrchestrateInput } from '../runner/orchestrate'
import { ProviderError } from '../runner/ProviderError'
import type { BotKey } from '../types/models'
import type { ReplyFunction, TurnReply, TurnRequest } from '../types/turn'
import type { TurnResult } from '../types/turnResult'
import { replyWith, startFakeDebate, words } from './fakeDebate'
import { TEST_DATABASES } from './testDatabases'

// What a fake bot does on a turn: answer normally, or something else a test needs.
type Twist = (request: TurnRequest, call: number) => Promise<TurnReply> | null

// A fake bot that answers every turn like a real one: an opening and a rebuttal of a set
// length, and a closing that ends with a Verdict line. `twist` can change any call.
function fakeBot(bot: BotKey, twist?: Twist) {
  const requests: TurnRequest[] = []
  const reply: ReplyFunction = async (request) => {
    requests.push(request)
    const changed = twist?.(request, requests.length)
    if (changed) {
      return changed
    }
    const name = BOT_NAMES[bot]
    if (request.userPrompt.includes('Round 3, closing')) {
      return replyWith(
        `${name} closes. ${words(30)}.\n\nVerdict: ${name} has made up its mind.`,
      )
    }
    return replyWith(`${name} argues. ${words(78)}`)
  }
  return { reply, requests }
}

// Four fake bots, with a twist for any of them.
function fakeBots(twists: Partial<Record<BotKey, Twist>> = {}) {
  const bots = Object.fromEntries(
    BOT_KEYS.map((bot) => [bot, fakeBot(bot, twists[bot])]),
  ) as Record<BotKey, ReturnType<typeof fakeBot>>
  const replies = Object.fromEntries(
    BOT_KEYS.map((bot) => [bot, bots[bot].reply]),
  ) as Record<BotKey, ReplyFunction>
  return { bots, replies }
}

// A run of the given debate, with anything changed that a test needs.
function run(
  db: Knex,
  debateId: number,
  replies: Record<BotKey, ReplyFunction>,
  overrides: Partial<OrchestrateInput> = {},
): Promise<
  ReturnType<typeof orchestrate> extends Promise<infer T> ? T : never
> {
  return orchestrate({
    db,
    debateId,
    replies,
    capUsd: 4.5,
    maxCostUsd: null,
    sleep: async () => {},
    now: () => 0,
    ...overrides,
  })
}

// Every saved message, in turn order, with the bot that sent it.
async function savedMessages(db: Knex, debateId: number) {
  return db('messages')
    .join('participants', 'participants.id', 'messages.participant_id')
    .where('messages.debate_id', debateId)
    .orderBy('messages.turn')
    .select(
      'messages.id',
      'messages.round',
      'messages.turn',
      'messages.kind',
      'messages.text',
      'messages.words',
      'messages.words_left_after',
      'messages.verdict',
      'messages.prompt_text',
      'participants.bot_key',
    )
}

describe.each(TEST_DATABASES)('orchestrate on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('plays all 12 turns in a rotating order and saves the debate as a draft', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)
    const { replies } = fakeBots()

    // Act
    const outcome = await run(db, debate.id, replies)

    // Assert
    expect(outcome).toEqual({ status: 'finished' })
    const messages = await savedMessages(db, debate.id)
    expect(messages.map((m) => [m.turn, m.round, m.bot_key, m.kind])).toEqual([
      [1, 1, 'claude', 'opening'],
      [2, 1, 'gpt', 'opening'],
      [3, 1, 'gemini', 'opening'],
      [4, 1, 'grok', 'opening'],
      [5, 2, 'gpt', 'rebuttal'],
      [6, 2, 'gemini', 'rebuttal'],
      [7, 2, 'grok', 'rebuttal'],
      [8, 2, 'claude', 'rebuttal'],
      [9, 3, 'gemini', 'closing'],
      [10, 3, 'grok', 'closing'],
      [11, 3, 'claude', 'closing'],
      [12, 3, 'gpt', 'closing'],
    ])
    const saved = await db('debates').where({ id: debate.id }).first()
    expect(saved.status).toBe('draft')
    expect(saved.finished_at).toBeTruthy()
    expect(Number(saved.estimated_cost_usd)).toBeGreaterThan(0)
  })

  it('shows openings only the brief, and later turns everything said before', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)
    const { replies } = fakeBots()

    // Act
    await run(db, debate.id, replies)

    // Assert
    const messages = await savedMessages(db, debate.id)
    for (const opening of messages.slice(0, 4)) {
      expect(opening.prompt_text).toContain('Nobody has spoken yet.')
    }
    const lastPrompt = messages[11].prompt_text
    for (const earlier of messages.slice(0, 11)) {
      expect(lastPrompt).toContain(earlier.text)
    }
    expect(lastPrompt).toContain('[Round 1] GPT (you): GPT argues.')
  })

  it('debates a question with the question prompts on every turn', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db, 1, 'The rules.', 'question')
    const { replies } = fakeBots()

    // Act
    await run(db, debate.id, replies)

    // Assert
    const messages = await savedMessages(db, debate.id)
    expect(messages).toHaveLength(12)
    for (const message of messages) {
      expect(message.prompt_text).toContain(
        '\nThe question: What is the meaning of life?\n',
      )
      expect(message.prompt_text).not.toContain('The experiment')
    }
    expect(messages[0].prompt_text).toContain(
      'Give your own answer to the question.',
    )
    expect(messages[11].prompt_text).toContain('State your final answer,')
  })

  it('numbers the openings by speaking order, not by which reply comes back first', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)
    const slow: Twist = (request) =>
      request.userPrompt.includes('Round 1')
        ? new Promise((resolve) =>
            setTimeout(
              () => resolve(replyWith(`Claude argues. ${words(50)}`)),
              30,
            ),
          )
        : null
    const { replies } = fakeBots({ claude: slow })

    // Act
    await run(db, debate.id, replies)

    // Assert
    const messages = await savedMessages(db, debate.id)
    const openings = messages.slice(0, 4)
    expect(openings[0]).toMatchObject({ turn: 1, bot_key: 'claude' })
    const claudeSavedLast = Math.max(...openings.map((m) => m.id))
    expect(openings[0].id).toBe(claudeSavedLast)
  })

  it('keeps every turn within its cap and every bot within its 250 words', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)
    const longWinded: Twist = (request) =>
      request.userPrompt.includes('Round 3')
        ? null
        : Promise.resolve(replyWith(`${words(140)}`))
    const { replies } = fakeBots({ gpt: longWinded })

    // Act
    await run(db, debate.id, replies)

    // Assert
    const messages = await savedMessages(db, debate.id)
    for (const bot of BOT_KEYS) {
      const own = messages.filter((m) => m.bot_key === bot)
      let used = 0
      for (const message of own) {
        expect(message.words).toBeLessThanOrEqual(Math.min(100, 250 - used))
        used += message.words
        expect(message.words_left_after).toBe(250 - used)
      }
    }
    const gpt = messages.filter((m) => m.bot_key === 'gpt')
    expect(gpt.map((m) => m.words).slice(0, 2)).toEqual([100, 100])
    expect(gpt[2].words).toBeLessThanOrEqual(50)
    expect(gpt[2].verdict).toBe('GPT has made up its mind.')
  })

  it('saves a verdict for every closing turn', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)
    const { replies } = fakeBots()

    // Act
    await run(db, debate.id, replies)

    // Assert
    const closings = (await savedMessages(db, debate.id)).filter(
      (m) => m.kind === 'closing',
    )
    expect(closings.map((m) => m.verdict)).toEqual([
      'Gemini has made up its mind.',
      'Grok has made up its mind.',
      'Claude has made up its mind.',
      'GPT has made up its mind.',
    ])
  })

  it('carries on when a bot refuses, and tells the others it did not reply', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)
    const refusesRebuttal: Twist = (request) =>
      request.userPrompt.includes('Round 2')
        ? Promise.resolve(replyWith('', { finishReason: 'refused' }))
        : null
    const { replies } = fakeBots({ grok: refusesRebuttal })

    // Act
    const outcome = await run(db, debate.id, replies)

    // Assert
    expect(outcome).toEqual({ status: 'finished' })
    const messages = await savedMessages(db, debate.id)
    expect(messages[6]).toMatchObject({
      turn: 7,
      bot_key: 'grok',
      kind: 'no_reply',
    })
    expect(messages[7].prompt_text).toContain(
      '[Round 2] Grok did not reply this turn.',
    )
    expect(messages).toHaveLength(12)
  })

  it('waits on its clock and tries again after a rate limit', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)
    const busyOnce: Twist = (request, call) =>
      call === 3
        ? Promise.reject(new ProviderError('Busy', 429, true, 5000))
        : null
    const { bots, replies } = fakeBots({ gemini: busyOnce })
    const waits: number[] = []

    // Act
    await run(db, debate.id, replies, {
      sleep: async (ms) => void waits.push(ms),
    })

    // Assert
    expect(waits).toEqual([5000])
    expect(bots.gemini.requests).toHaveLength(4)
    const geminiClosing = (await savedMessages(db, debate.id))[8]
    expect(geminiClosing).toMatchObject({ bot_key: 'gemini', kind: 'closing' })
  })

  it('stops cleanly before a call that could pass the cap, keeping what was said', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)
    const expensive: Twist = (request) =>
      request.userPrompt.includes('Round 3')
        ? null
        : Promise.resolve(
            replyWith(`Claude argues. ${words(60)}`, {
              inputTokens: 1_000_000,
            }),
          )
    const { bots, replies } = fakeBots({ claude: expensive })
    const heard: TurnResult[] = []

    // Act
    const outcome = await run(db, debate.id, replies, {
      capUsd: 0.15,
      onTurn: (result) => heard.push(result),
    })

    // Assert
    expect(outcome.status).toBe('stopped')
    expect(outcome.status === 'stopped' && outcome.reasons[0]).toContain(
      'Anthropic:',
    )
    expect(bots.claude.requests).toHaveLength(2)
    const messages = await savedMessages(db, debate.id)
    expect(messages.map((m) => m.turn)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(heard).toHaveLength(10)
    const saved = await db('debates').where({ id: debate.id }).first()
    expect(saved.status).toBe('running')
  })

  it('resumes a stopped debate, playing only the turns that are missing', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)
    const expensive: Twist = (request) =>
      request.userPrompt.includes('Round 3')
        ? null
        : Promise.resolve(
            replyWith(`Claude argues. ${words(60)}`, {
              inputTokens: 1_000_000,
            }),
          )
    await run(db, debate.id, fakeBots({ claude: expensive }).replies, {
      capUsd: 0.15,
    })
    const second = fakeBots()

    // Act
    const outcome = await run(db, debate.id, second.replies, { capUsd: 10 })

    // Assert
    expect(outcome).toEqual({ status: 'finished' })
    expect(second.bots.claude.requests).toHaveLength(1)
    expect(second.bots.gpt.requests).toHaveLength(1)
    expect(second.bots.gemini.requests).toHaveLength(0)
    const messages = await savedMessages(db, debate.id)
    expect(messages.map((m) => m.turn)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ])
  })

  it('resumes after a crash in round 1, filling in only the missing opening', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)
    const crashes: Twist = () =>
      Promise.reject(new TypeError('the power went out'))
    const first = run(db, debate.id, fakeBots({ grok: crashes }).replies)
    await expect(first).rejects.toThrow('the power went out')
    const second = fakeBots()

    // Act
    const outcome = await run(db, debate.id, second.replies)

    // Assert
    expect(outcome).toEqual({ status: 'finished' })
    expect(second.bots.grok.requests).toHaveLength(3)
    expect(second.bots.claude.requests).toHaveLength(2)
    const messages = await savedMessages(db, debate.id)
    expect(messages[3]).toMatchObject({
      turn: 4,
      bot_key: 'grok',
      kind: 'opening',
    })
    expect(messages[3].prompt_text).toContain('Nobody has spoken yet.')
  })

  it('refuses to run a debate that has already finished', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)
    await run(db, debate.id, fakeBots().replies)

    // Act
    const again = run(db, debate.id, fakeBots().replies)

    // Assert
    await expect(again).rejects.toThrow('is already a draft')
  })
})
