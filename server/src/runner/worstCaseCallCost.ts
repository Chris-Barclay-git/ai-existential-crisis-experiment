import type { ModelPrice } from '../types/models'
import { costOf } from './costOf'

// The most one call could cost: its input, plus every token up to the ceiling billed as
// output. The orchestrator checks this against the cap before every call.
export function worstCaseCallCost(
  price: ModelPrice,
  inputTokens: number,
  maxTokens: number,
): number {
  return costOf(price, {
    inputTokens,
    outputTokens: maxTokens,
    reasoningTokens: null,
  })
}
