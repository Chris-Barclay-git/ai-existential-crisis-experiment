import type { Knex } from 'knex'
import { MAX_TOKENS, RETRY_MAX_TOKENS } from '../data/debateSettings'
import { MODEL_PRICES } from '../data/modelPrices'
import { finishDebate } from '../db/finishDebate'
import { loadDebate } from '../db/loadDebate'
import type { DebateParticipant, LoadedDebate } from '../types/loadedDebate'
import type { BotKey, Provider } from '../types/models'
import type { ReplyFunction } from '../types/turn'
import type { TurnResult } from '../types/turnResult'
import { buildTurnPrompt } from './buildTurnPrompt'
import { costOf } from './costOf'
import { estimateInputTokens } from './estimateInputTokens'
import { ROUND_KINDS } from './prompts/turnInstructions'
import { SpendCapReached } from './SpendCapReached'
import { speakingOrder } from './speakingOrder'
import { takeTurn } from './takeTurn'

// Everything a run needs. `replies` holds each bot's adapter; tests pass fake models.
export interface OrchestrateInput {
  db: Knex
  debateId: number
  replies: Record<BotKey, ReplyFunction>
  capUsd: number
  maxCostUsd: number | null
  sleep?: (ms: number) => Promise<void>
  now?: () => number
  onTurn?: (result: TurnResult) => void // hears each turn as it is saved
}

// How a run ended: the whole debate done, or stopped before a spending limit.
export type OrchestrateOutcome =
  { status: 'finished' } | { status: 'stopped'; reasons: string[] }

// One turn to play: who speaks, and its place in the debate.
interface Slot {
  participant: DebateParticipant
  round: number
  turn: number
}

const NONE: Record<Provider, number> = {
  anthropic: 0,
  openai: 0,
  google: 0,
  xai: 0,
}

// The most one opening call could cost, retry included, so the four openings asked at the
// same time can hold each other's worst case back from the spending limits.
function openingWorstCase(debate: LoadedDebate, slot: Slot): number {
  const price = MODEL_PRICES[slot.participant.modelId]
  if (!price) {
    throw new Error(
      `No price for ${slot.participant.modelId} in data/modelPrices.ts`,
    )
  }
  const prompt = buildTurnPrompt({
    bot: slot.participant.bot,
    bots: debate.participants.map((p) => p.bot),
    kind: debate.vaultKind,
    brief: debate.brief,
    round: 1,
    transcript: [],
    wordsUsed: 0,
  })
  const inputTokens = estimateInputTokens(
    debate.systemPrompt,
    prompt,
    slot.participant.provider,
  )
  return costOf(price, {
    inputTokens: inputTokens * 2,
    outputTokens: MAX_TOKENS + RETRY_MAX_TOKENS,
    reasoningTokens: null,
  })
}

// Runs a debate, or the rest of one, and saves every turn as it goes. Each round's
// speaking order moves everyone along one place, starting from a place set by the debate's
// id. Round 1's openings are asked at the same time, each seeing only the brief, and their
// turn numbers come from the speaking order, not from which reply arrives first. In rounds
// 2 and 3 the bots speak one by one, each seeing the debate so far, loaded from this
// debate's own saved messages. Turns already saved are skipped, so the same function
// resumes a stopped or crashed debate. Stops cleanly before a spending limit would be
// passed; when every turn is saved the debate becomes a draft.
export async function orchestrate(
  input: OrchestrateInput,
): Promise<OrchestrateOutcome> {
  const { db, debateId } = input
  let debate = await loadDebate(db, debateId)
  if (!debate) {
    throw new Error(`There is no debate ${debateId}`)
  }
  if (debate.status !== 'running') {
    throw new Error(
      `Debate ${debateId} is already a ${debate.status}, so there is nothing to run.`,
    )
  }

  const bots = debate.participants.map((p) => p.bot)
  const shared = {
    db,
    capUsd: input.capUsd,
    maxCostUsd: input.maxCostUsd,
    sleep: input.sleep,
    now: input.now,
  }

  for (let round = 1; round <= ROUND_KINDS.length; round++) {
    const order = speakingOrder(bots, round, debate.id - 1)
    const saved = new Set(debate.turns.map((t) => t.turn))
    const missing: Slot[] = order
      .map((bot, i) => ({
        participant: debate!.participants.find((p) => p.bot === bot)!,
        round,
        turn: (round - 1) * bots.length + i + 1,
      }))
      .filter((slot) => !saved.has(slot.turn))

    if (round === 1) {
      const current = debate
      const worst = missing.map((slot) => openingWorstCase(current, slot))
      const results = await Promise.allSettled(
        missing.map((slot, i) => {
          const reservedUsd = { ...NONE }
          missing.forEach((other, j) => {
            if (j !== i) {
              reservedUsd[other.participant.provider] += worst[j]
            }
          })
          return takeTurn({
            ...shared,
            debate: current,
            participant: slot.participant,
            round,
            turn: slot.turn,
            transcript: [],
            wordsUsed: 0,
            reply: input.replies[slot.participant.bot],
            reservedUsd,
          }).then((result) => {
            input.onTurn?.(result)
            return result
          })
        }),
      )
      const failed = results.filter((r) => r.status === 'rejected')
      const stopped = failed.find((r) => r.reason instanceof SpendCapReached)
      const crashed = failed.find((r) => !(r.reason instanceof SpendCapReached))
      if (crashed) {
        throw crashed.reason
      }
      if (stopped) {
        return { status: 'stopped', reasons: stopped.reason.reasons }
      }
    } else {
      for (const slot of missing) {
        debate = (await loadDebate(db, debateId))!
        const wordsUsed = debate.turns
          .filter((t) => t.bot === slot.participant.bot)
          .reduce((sum, t) => sum + t.words, 0)
        try {
          const result = await takeTurn({
            ...shared,
            debate,
            participant: slot.participant,
            round,
            turn: slot.turn,
            transcript: debate.turns,
            wordsUsed,
            reply: input.replies[slot.participant.bot],
          })
          input.onTurn?.(result)
        } catch (error) {
          if (error instanceof SpendCapReached) {
            return { status: 'stopped', reasons: error.reasons }
          }
          throw error
        }
      }
    }
    debate = (await loadDebate(db, debateId))!
  }

  await finishDebate(db, debateId)
  return { status: 'finished' }
}
