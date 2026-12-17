import type { ModelPrice } from '../types/models'
import type { TurnReply } from '../types/turn'

// What one call cost in US dollars: input tokens at the input price, plus visible output
// and hidden reasoning tokens at the output price (every provider bills thinking as
// output). Adapters never count reasoning inside outputTokens as well, so nothing is
// counted twice; when a provider doesn't report reasoning apart, it is inside
// outputTokens and reasoningTokens is null.
export function costOf(
  price: ModelPrice,
  usage: Pick<TurnReply, 'inputTokens' | 'outputTokens' | 'reasoningTokens'>,
): number {
  const output = usage.outputTokens + (usage.reasoningTokens ?? 0)
  return (
    (usage.inputTokens * price.inputPerMillion +
      output * price.outputPerMillion) /
    1_000_000
  )
}
