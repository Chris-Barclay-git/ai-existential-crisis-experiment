import type { Knex } from 'knex'
import { BOT_KEYS, BOT_NAMES, MODEL_SETS } from '../data/models'
import { createDebate } from '../db/createDebate'
import { getVaultByNumber } from '../db/getVaultByNumber'
import { loadDebate } from '../db/loadDebate'
import { migrate } from '../db/migrate'
import { seedVaults } from '../db/seeds/seedVaults'
import { orchestrate } from '../runner/orchestrate'
import type { BotKey } from '../types/models'
import type { LoadedDebate } from '../types/loadedDebate'
import type { ReplyFunction, TurnReply, TurnRequest } from '../types/turn'
import type { VaultKind } from '../types/vaultKind'

// Sets up the database with the vaults and one new dev debate on the given vault (or
// experiment or question, by kind), and returns the debate as loaded. Safe to call again on the same database for a second
// debate. Shared by the turn, orchestrator and clean memory tests.
export async function startFakeDebate(
  db: Knex,
  vaultNumber = 11,
  systemPrompt = 'The rules.',
  kind: VaultKind = 'vault',
): Promise<LoadedDebate> {
  await migrate(db)
  await seedVaults(db)
  const vault = (await getVaultByNumber(db, vaultNumber, kind))!
  const id = await createDebate(db, {
    vaultId: vault.id,
    setName: 'dev',
    bots: MODEL_SETS.dev.bots,
    systemPrompt,
    promptVersion: '1',
  })
  return (await loadDebate(db, id))!
}

// A plain reply with the given text, shaped like any adapter's.
export function replyWith(
  text: string,
  overrides: Partial<TurnReply> = {},
): TurnReply {
  return {
    text,
    inputTokens: 1000,
    outputTokens: 150,
    reasoningTokens: 50,
    finishReason: 'stop',
    settingsSent: { model: 'fake', max_tokens: 4000 },
    ...overrides,
  }
}

// A fake model that answers each call with the next step of its script: a reply, or an
// error to throw. It records every request it was sent.
export function scriptedModel(steps: (TurnReply | Error)[]) {
  const requests: TurnRequest[] = []
  const reply: ReplyFunction = async (request) => {
    requests.push(request)
    const step = steps[requests.length - 1] ?? steps.at(-1)
    if (step instanceof Error) {
      throw step
    }
    return step!
  }
  return { reply, requests }
}

// Makes text of exactly `count` words.
export function words(count: number, word = 'word'): string {
  return Array.from({ length: count }, () => word).join(' ')
}

// Sets up the database and adds a debate on a vault (11 unless given), or on an
// experiment, already in the given state, for the publishing and site tests. Returns its id.
export async function addDebateIn(
  db: Knex,
  setName: 'flagship' | 'dev',
  status: 'running' | 'draft' | 'published',
  featured = false,
  vaultNumber = 11,
  kind: VaultKind = 'vault',
): Promise<number> {
  await migrate(db)
  await seedVaults(db)
  const vault = (await getVaultByNumber(db, vaultNumber, kind))!
  const id = await createDebate(db, {
    vaultId: vault.id,
    setName,
    bots: MODEL_SETS[setName].bots,
    systemPrompt: 'The rules.',
    promptVersion: '2',
  })
  await db('debates')
    .where({ id })
    .update({
      status,
      featured,
      published_at:
        status === 'published' ? new Date('2026-12-18T09:00:00Z') : null,
    })
  return id
}

// Plays a whole debate with fake bots through the real orchestrator, so it ends as a draft
// with real closing verdicts. Each bot's verdict can be set, or null to leave it out, and
// any bot in `refuseRebuttal` refuses its round 2 turn, so it is saved as no_reply.
export async function playFakeDebate(
  db: Knex,
  debateId: number,
  verdicts: Partial<Record<BotKey, string | null>> = {},
  refuseRebuttal: BotKey[] = [],
): Promise<void> {
  const replies = Object.fromEntries(
    BOT_KEYS.map((bot) => {
      const reply: ReplyFunction = async (request) => {
        if (
          refuseRebuttal.includes(bot) &&
          request.userPrompt.includes('Round 2, rebuttal')
        ) {
          return replyWith('', { finishReason: 'refused' })
        }
        if (!request.userPrompt.includes('Round 3, closing')) {
          return replyWith(`${BOT_NAMES[bot]} argues. ${words(60)}`)
        }
        const verdict =
          bot in verdicts ? verdicts[bot] : `${BOT_NAMES[bot]} has decided.`
        return replyWith(
          verdict === null
            ? `${BOT_NAMES[bot]} closes. ${words(20)}.`
            : `${BOT_NAMES[bot]} closes. ${words(20)}.\n\nVerdict: ${verdict}`,
        )
      }
      return [bot, reply]
    }),
  ) as Record<BotKey, ReplyFunction>
  await orchestrate({
    db,
    debateId,
    replies,
    capUsd: 100,
    maxCostUsd: null,
    sleep: async () => {},
    now: () => 0,
  })
}
