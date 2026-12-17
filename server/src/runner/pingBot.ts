import type { Knex } from 'knex'
import { MAX_TOKENS } from '../data/debateSettings'
import { MODEL_PRICES } from '../data/modelPrices'
import { logSpend } from '../db/logSpend'
import type { BotModel, BotKey } from '../types/models'
import type { PingResult } from '../types/pingResult'
import type { ReplyFunction, TurnReply } from '../types/turn'
import { costOf } from './costOf'
import { countWords } from './countWords'

// The test prompt: neutral, and long enough (about 130 words) to check that a reply fits
// inside the token ceiling, thinking included, and ends with "stop" rather than "length".
export const PING_SYSTEM_PROMPT =
  'This is a short connection test before a debate between AI models. Reply in plain text.'
export const PING_USER_PROMPT =
  'In about 130 words, explain what a word budget is in a debate between AI models, and why it makes the debate fairer.'

// Sends one bot the test prompt and records the call in spend_log, whether it works or
// not, so even a failed ping counts toward the spending cap. Returns what happened for
// printing. `reply` and `now` are passed in, so tests use a fake model and a fake clock.
export async function pingBot(
  db: Knex,
  bot: BotKey,
  model: BotModel,
  reply: ReplyFunction,
  now: () => number = Date.now,
): Promise<PingResult> {
  const price = MODEL_PRICES[model.modelId]
  if (!price) {
    throw new Error(`No price for ${model.modelId} in data/modelPrices.ts`)
  }

  const started = now()
  let result: TurnReply | null = null
  let error: string | null = null
  try {
    result = await reply({
      systemPrompt: PING_SYSTEM_PROMPT,
      userPrompt: PING_USER_PROMPT,
      maxTokens: MAX_TOKENS,
      temperature: 1,
    })
  } catch (caught) {
    error = caught instanceof Error ? caught.message : String(caught)
  }
  const latencyMs = now() - started

  const usage = result ?? {
    inputTokens: 0,
    outputTokens: 0,
    reasoningTokens: null,
  }
  const costUsd = costOf(price, usage)
  const spendLogId = await logSpend(db, {
    provider: model.provider,
    modelId: model.modelId,
    purpose: 'ping',
    debateId: null,
    inputTokens: usage.inputTokens,
    outputTokens: usage.outputTokens,
    reasoningTokens: usage.reasoningTokens,
    costUsd,
    succeeded: result !== null && result.finishReason === 'stop',
  })

  return {
    bot,
    provider: model.provider,
    modelId: model.modelId,
    reply: result,
    error,
    words: result ? countWords(result.text) : 0,
    costUsd,
    latencyMs,
    spendLogId,
  }
}
