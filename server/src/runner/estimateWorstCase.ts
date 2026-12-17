import {
  MAX_TOKENS,
  RETRY_MAX_TOKENS,
  TURN_WORD_CAP,
} from '../data/debateSettings'
import { MODEL_PRICES } from '../data/modelPrices'
import {
  HIDDEN_INPUT_TOKENS,
  PROMPT_FRAMING_WORDS,
  TOKENS_PER_WORD,
} from '../data/spendSettings'
import type { CostEstimate } from '../types/costEstimate'
import type { BotKey, BotModel } from '../types/models'
import { countWords } from './countWords'
import { ROUND_KINDS } from './prompts/turnInstructions'
import { worstCaseCallCost } from './worstCaseCallCost'

// The most a whole debate could cost, assuming everything goes wrong: every turn's prompt
// is as long as it could ever be (rules, brief and every turn of the debate at the full
// 100 words), every turn uses its whole token ceiling, comes back empty, and its one retry
// uses the whole larger ceiling too. Real debates cost far less; this is what the spending
// cap is checked against before a run starts. Grok's thinking isn't limited by the ceiling,
// so its figure assumes it is.
export function estimateWorstCase(
  bots: Record<BotKey, BotModel>,
  systemPrompt: string,
  brief: string,
): CostEstimate {
  const entries = Object.values(bots)
  const turns = ROUND_KINDS.length * entries.length
  const promptWords =
    countWords(systemPrompt) +
    countWords(brief) +
    PROMPT_FRAMING_WORDS +
    turns * TURN_WORD_CAP
  const promptTokens = Math.ceil(promptWords * TOKENS_PER_WORD)

  const estimate: CostEstimate = {
    byProvider: { anthropic: 0, openai: 0, google: 0, xai: 0 },
    totalUsd: 0,
    inputTokensPerCall: { anthropic: 0, openai: 0, google: 0, xai: 0 },
  }

  for (const bot of entries) {
    const price = MODEL_PRICES[bot.modelId]
    if (!price) {
      throw new Error(`No price for ${bot.modelId} in data/modelPrices.ts`)
    }
    const inputTokens = promptTokens + HIDDEN_INPUT_TOKENS[bot.provider]
    const perTurn =
      worstCaseCallCost(price, inputTokens, MAX_TOKENS) +
      worstCaseCallCost(price, inputTokens, RETRY_MAX_TOKENS)
    const cost = perTurn * ROUND_KINDS.length

    estimate.byProvider[bot.provider] += cost
    estimate.totalUsd += cost
    estimate.inputTokensPerCall[bot.provider] = inputTokens
  }
  return estimate
}
