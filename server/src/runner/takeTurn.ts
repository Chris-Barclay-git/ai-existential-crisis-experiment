import type { Knex } from 'knex'
import {
  DEBATE_WORD_BUDGET,
  MAX_TOKENS,
  RETRY_MAX_TOKENS,
} from '../data/debateSettings'
import { MODEL_PRICES } from '../data/modelPrices'
import { HIDDEN_INPUT_TOKENS, TOKENS_PER_WORD } from '../data/spendSettings'
import { getDebateSpend } from '../db/getDebateSpend'
import { getSpendByProvider } from '../db/getSpendByProvider'
import { logSpend } from '../db/logSpend'
import { saveMessage } from '../db/saveMessage'
import { saveSettingsSent } from '../db/saveSettingsSent'
import type { DebateParticipant, LoadedDebate } from '../types/loadedDebate'
import type { Provider } from '../types/models'
import type { TranscriptEntry } from '../types/transcriptEntry'
import type { ReplyFunction, TurnReply } from '../types/turn'
import type { TurnResult } from '../types/turnResult'
import { buildTurnPrompt } from './buildTurnPrompt'
import { callWithRetries } from './callWithRetries'
import { checkSpendCap } from './checkSpendCap'
import { costOf } from './costOf'
import { countWords } from './countWords'
import { fitReply } from './fitReply'
import { ProviderError } from './ProviderError'
import { ROUND_KINDS } from './prompts/turnInstructions'
import { SpendCapReached } from './SpendCapReached'
import { turnWordCap } from './turnWordCap'
import { wordsLeft } from './wordsLeft'

// Everything one turn needs.
export interface TurnInput {
  db: Knex
  debate: LoadedDebate
  participant: DebateParticipant
  round: number
  turn: number
  transcript: TranscriptEntry[] // this debate's earlier messages
  wordsUsed: number // this bot's words so far
  reply: ReplyFunction
  capUsd: number
  maxCostUsd: number | null
  // The most other calls running at the same time could cost, per company, so calls made
  // together in round 1 can't pass a limit between them.
  reservedUsd?: Record<Provider, number>
  sleep?: (ms: number) => Promise<void>
  now?: () => number
}

const NONE: Record<Provider, number> = {
  anthropic: 0,
  openai: 0,
  google: 0,
  xai: 0,
}

// Plays one bot's turn from start to finish: builds its prompt, checks the call can't pass a
// spending limit, calls the model (retrying rate limits and server errors), retries once
// with a bigger ceiling if the reply ran out of room with no text, fits the reply to the
// bot's word limit, keeping a closing turn's verdict, and saves it. Every call is logged in
// spend_log. A refusal, or a call that keeps failing, is saved as a turn the bot missed,
// and the debate goes on. Throws SpendCapReached instead of making a call that could pass
// a limit.
export async function takeTurn(input: TurnInput): Promise<TurnResult> {
  const { db, debate, participant } = input
  const now = input.now ?? Date.now
  const reserved = input.reservedUsd ?? NONE
  const kind = ROUND_KINDS[input.round - 1]
  const price = MODEL_PRICES[participant.modelId]
  if (!kind) {
    throw new Error(`There is no round ${input.round}`)
  }
  if (!price) {
    throw new Error(
      `No price for ${participant.modelId} in data/modelPrices.ts`,
    )
  }

  const prompt = buildTurnPrompt({
    bot: participant.bot,
    bots: debate.participants.map((p) => p.bot),
    brief: debate.brief,
    round: input.round,
    transcript: input.transcript,
    wordsUsed: input.wordsUsed,
  })
  const cap = turnWordCap(input.wordsUsed)
  const inputTokens =
    Math.ceil(
      countWords(`${debate.systemPrompt} ${prompt}`) * TOKENS_PER_WORD,
    ) + HIDDEN_INPUT_TOKENS[participant.provider]

  // Why the last call failed, when it kept failing.
  let failure: string | null = null

  // Refuses a call whose worst case could pass the cap or --max-cost.
  async function checkCap(maxTokens: number) {
    const spend = await getSpendByProvider(db)
    const debateSpent = await getDebateSpend(db, debate.id)
    const reservedTotal = Object.values(reserved).reduce((a, b) => a + b, 0)
    const spent = { ...NONE }
    for (const provider of Object.keys(NONE) as Provider[]) {
      spent[provider] = spend[provider].costUsd + reserved[provider]
    }
    const callWorst = costOf(price!, {
      inputTokens,
      outputTokens: maxTokens,
      reasoningTokens: null,
    })
    const check = checkSpendCap({
      spent,
      planned: { ...NONE, [participant.provider]: callWorst },
      capUsd: input.capUsd,
      maxCostUsd: input.maxCostUsd,
      alreadyInRunUsd: debateSpent + reservedTotal,
    })
    if (!check.allowed) {
      throw new SpendCapReached(check.reasons)
    }
  }

  // One call, with its retries, every attempt logged. Gives null when it keeps failing.
  async function attempt(
    maxTokens: number,
    purpose: 'debate' | 'retry',
  ): Promise<TurnReply | null> {
    const logFailure = async () => {
      await logSpend(db, {
        provider: participant.provider,
        modelId: participant.modelId,
        purpose,
        debateId: debate.id,
        inputTokens: 0,
        outputTokens: 0,
        reasoningTokens: null,
        costUsd: 0,
        succeeded: false,
      })
    }
    try {
      const reply = await callWithRetries(
        () =>
          input.reply({
            systemPrompt: debate.systemPrompt,
            userPrompt: prompt,
            maxTokens,
          }),
        logFailure,
        input.sleep,
      )
      await logSpend(db, {
        provider: participant.provider,
        modelId: participant.modelId,
        purpose,
        debateId: debate.id,
        inputTokens: reply.inputTokens,
        outputTokens: reply.outputTokens,
        reasoningTokens: reply.reasoningTokens,
        costUsd: costOf(price!, reply),
        succeeded: reply.finishReason === 'stop',
      })
      await saveSettingsSent(db, participant.id, reply.settingsSent)
      return reply
    } catch (error) {
      if (error instanceof ProviderError) {
        failure = error.message
        return null
      }
      throw error
    }
  }

  const started = now()
  await checkCap(MAX_TOKENS)
  const first = await attempt(MAX_TOKENS, 'debate')
  // A reply that ran out of room before writing anything gets one more try with more room.
  let final = first
  if (first?.finishReason === 'length' && first.text === '') {
    await checkCap(RETRY_MAX_TOKENS)
    final = await attempt(RETRY_MAX_TOKENS, 'retry')
  }
  const latencyMs = now() - started
  const replies = [first, final !== first ? final : null].filter(
    (r): r is TurnReply => r !== null,
  )

  // The reply that counts is the retry if there was one, otherwise the first. It is used
  // if it has text and wasn't refused; a reply cut off at the ceiling is used as far as it
  // got, then fitted to the bot's words like any other.
  const usableText =
    final !== null &&
    final.text !== '' &&
    (final.finishReason === 'stop' || final.finishReason === 'length')
      ? final.text
      : null
  const fitted =
    usableText === null ? null : fitReply(usableText, cap, kind === 'closing')
  const replied = fitted !== null && fitted.text !== ''

  let error: string | null = null
  if (!replied) {
    error =
      failure ??
      (final?.finishReason === 'refused'
        ? 'The model refused to reply.'
        : 'The reply was empty.')
  }

  const words = replied ? fitted.words : 0
  const result: TurnResult = {
    bot: participant.bot,
    round: input.round,
    turn: input.turn,
    kind: replied ? kind : 'no_reply',
    text: replied ? fitted.text : '',
    words,
    wordsLeftAfter: wordsLeft(DEBATE_WORD_BUDGET, input.wordsUsed + words),
    wasShortened: replied ? fitted.wasShortened : false,
    verdict: replied ? fitted.verdict : null,
    costUsd: replies.reduce((sum, r) => sum + costOf(price, r), 0),
    latencyMs,
    finishReason: final?.finishReason ?? 'error',
    error,
  }

  await saveMessage(db, {
    debateId: debate.id,
    participantId: participant.id,
    round: result.round,
    turn: result.turn,
    kind: result.kind,
    text: result.text,
    words: result.words,
    wordsLeftAfter: result.wordsLeftAfter,
    wasShortened: result.wasShortened,
    verdict: result.verdict,
    inputTokens: replies.reduce((sum, r) => sum + r.inputTokens, 0),
    outputTokens: replies.reduce((sum, r) => sum + r.outputTokens, 0),
    reasoningTokens: replies.some((r) => r.reasoningTokens !== null)
      ? replies.reduce((sum, r) => sum + (r.reasoningTokens ?? 0), 0)
      : null,
    costUsd: result.costUsd,
    finishReason: result.finishReason,
    promptText: prompt,
    latencyMs,
  })
  return result
}
