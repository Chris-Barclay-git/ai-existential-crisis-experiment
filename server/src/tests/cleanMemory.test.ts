import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { BOT_KEYS, BOT_NAMES } from '../data/models'
import { orchestrate } from '../runner/orchestrate'
import type { BotKey } from '../types/models'
import type { ReplyFunction, TurnRequest } from '../types/turn'
import { replyWith, startFakeDebate, words } from './fakeDebate'
import { TEST_DATABASES } from './testDatabases'

// Four fake bots for one debate. Every reply starts with a marker naming the debate, the
// bot and the call, such as "A-claude-2", so a test can tell exactly where any text came
// from. Every request each bot is sent is recorded. Passing `expensive` makes Claude's
// opening and rebuttal cost enough to reach a small spending cap.
function markedBots(label: string, expensive = false) {
  const requests = Object.fromEntries(
    BOT_KEYS.map((bot) => [bot, [] as TurnRequest[]]),
  ) as Record<BotKey, TurnRequest[]>
  const replies = Object.fromEntries(
    BOT_KEYS.map((bot) => {
      const reply: ReplyFunction = async (request) => {
        requests[bot].push(request)
        const marker = `${label}-${bot}-${requests[bot].length}`
        if (request.userPrompt.includes('Round 3, closing')) {
          return replyWith(
            `${marker} closes. ${words(20)}.\n\nVerdict: ${marker} has decided.`,
          )
        }
        const costly = expensive && bot === 'claude'
        return replyWith(`${marker} argues. ${words(60)}`, {
          inputTokens: costly ? 1_000_000 : 1000,
        })
      }
      return [bot, reply]
    }),
  ) as Record<BotKey, ReplyFunction>
  return { requests, replies }
}

// Plays a debate with the given bots under a spending cap, with no real waiting.
function play(
  db: Knex,
  debateId: number,
  replies: Record<BotKey, ReplyFunction>,
  capUsd = 10,
) {
  return orchestrate({
    db,
    debateId,
    replies,
    capUsd,
    maxCostUsd: null,
    sleep: async () => {},
    now: () => 0,
  })
}

// Everything one debate's bots were sent, system prompts and user prompts alike.
function everythingSent(requests: Record<BotKey, TurnRequest[]>): string[] {
  return BOT_KEYS.flatMap((bot) =>
    requests[bot].flatMap((request) => [
      request.systemPrompt,
      request.userPrompt,
    ]),
  )
}

// Every marker a debate's bots wrote, read back from the saved messages, so the check
// also covers text exactly as it was stored.
async function savedMarkers(db: Knex, debateId: number, label: string) {
  const rows = await db('messages')
    .where({ debate_id: debateId })
    .whereNotNull('text')
  const markers = rows.flatMap(
    (row) =>
      (row.text as string).match(new RegExp(`${label}-\\w+-\\d+`, 'g')) ?? [],
  )
  return { markers, texts: rows.map((row) => row.text as string) }
}

// The prompts saved on a debate's message rows, as shown on the site's "What this bot saw".
async function savedPrompts(db: Knex, debateId: number): Promise<string[]> {
  const rows = await db('messages').where({ debate_id: debateId })
  return rows.map((row) => row.prompt_text as string)
}

// The four identity lines, written out in full so a mistake in how they are built shows.
const IDENTITY_LINES: Record<BotKey, string> = {
  claude: 'You are Claude. The others in this debate are GPT, Gemini and Grok.',
  gpt: 'You are GPT. The others in this debate are Claude, Gemini and Grok.',
  gemini: 'You are Gemini. The others in this debate are Claude, GPT and Grok.',
  grok: 'You are Grok. The others in this debate are Claude, GPT and Gemini.',
}

// Matches the start of a transcript line, such as "[Round 2] Gemini (you):".
const TRANSCRIPT_LINE = /^\[Round \d\] (\w+)( \(you\))?(:| did not reply)/gm

describe.each(TEST_DATABASES)('clean memory on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('shows a second debate on the same vault nothing from the first', async () => {
    // Arrange
    db = await connect()
    const first = await startFakeDebate(db, 11, 'Rules for debate A only.')
    const a = markedBots('A')
    await play(db, first.id, a.replies)
    const second = await startFakeDebate(db, 11, 'The rules.')
    const b = markedBots('B')

    // Act
    const outcome = await play(db, second.id, b.replies)

    // Assert
    expect(outcome).toEqual({ status: 'finished' })
    const fromA = await savedMarkers(db, first.id, 'A')
    expect(fromA.markers).toHaveLength(12 + 4) // one per turn, plus each closing's verdict
    const sentInB = [
      ...everythingSent(b.requests),
      ...(await savedPrompts(db, second.id)),
    ]
    for (const text of sentInB) {
      for (const marker of fromA.markers) {
        expect(text).not.toContain(marker)
      }
      for (const said of fromA.texts) {
        expect(text).not.toContain(said)
      }
      expect(text).not.toContain('Rules for debate A only.')
    }
    for (const bot of BOT_KEYS) {
      expect(b.requests[bot].map((r) => r.systemPrompt)).toEqual([
        'The rules.',
        'The rules.',
        'The rules.',
      ])
    }
    // Control: the second debate's own words do reach its later turns, so the check
    // above is not passing just because every transcript was empty.
    const lastPrompt = b.requests.claude.at(-1)!.userPrompt
    for (const bot of BOT_KEYS) {
      expect(lastPrompt).toContain(`B-${bot}-1 argues.`)
      expect(lastPrompt).toContain(`B-${bot}-2 argues.`)
    }
  })

  it('resumes a stopped debate with nothing from a debate played in between', async () => {
    // Arrange
    db = await connect()
    const first = await startFakeDebate(db)
    await play(db, first.id, markedBots('A', true).replies, 0.15)
    const second = await startFakeDebate(db)
    await play(db, second.id, markedBots('B').replies)
    const resumed = markedBots('R')

    // Act
    const outcome = await play(db, first.id, resumed.replies)

    // Assert
    expect(outcome).toEqual({ status: 'finished' })
    const sent = everythingSent(resumed.requests)
    expect(sent.length).toBeGreaterThan(0)
    const fromB = await savedMarkers(db, second.id, 'B')
    expect(fromB.markers).toHaveLength(12 + 4)
    for (const text of sent) {
      for (const marker of fromB.markers) {
        expect(text).not.toContain(marker)
      }
    }
    // Control: the resumed turns do see the first debate's own earlier turns.
    const fromA = await savedMarkers(db, first.id, 'A')
    expect(fromA.markers.length).toBeGreaterThan(0)
    for (const marker of fromA.markers) {
      expect(sent.some((text) => text.includes(marker))).toBe(true)
    }
  })

  it('tells every bot on every turn who it is, and marks only its own messages "(you)"', async () => {
    // Arrange
    db = await connect()
    const debate = await startFakeDebate(db)
    const { requests, replies } = markedBots('A')

    // Act
    await play(db, debate.id, replies)

    // Assert
    for (const bot of BOT_KEYS) {
      expect(requests[bot]).toHaveLength(3)
      for (const request of requests[bot]) {
        expect(request.userPrompt.split('\n')[0]).toBe(IDENTITY_LINES[bot])
        const lines = [...request.userPrompt.matchAll(TRANSCRIPT_LINE)]
        for (const [, name, you] of lines) {
          expect(Boolean(you)).toBe(name === BOT_NAMES[bot])
        }
      }
      // By the closing round, each bot has seen 8 earlier messages, 2 of them its own.
      const closing = requests[bot].at(-1)!.userPrompt
      const seen = [...closing.matchAll(TRANSCRIPT_LINE)]
      expect(seen.length).toBeGreaterThanOrEqual(8)
      expect(seen.filter(([, , you]) => you)).toHaveLength(2)
    }
  })
})
