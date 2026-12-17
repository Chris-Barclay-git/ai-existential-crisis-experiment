import { HIDDEN_INPUT_TOKENS, TOKENS_PER_WORD } from '../data/spendSettings'
import type { Provider } from '../types/models'
import { countWords } from './countWords'

// Roughly how many input tokens one call will send: the words of its rules and prompt at
// 1.35 tokens a word, plus anything the company adds on its own (xAI's hidden
// instructions). For spending checks only; real costs use the counts each company reports.
export function estimateInputTokens(
  systemPrompt: string,
  prompt: string,
  provider: Provider,
): number {
  return (
    Math.ceil(countWords(`${systemPrompt} ${prompt}`) * TOKENS_PER_WORD) +
    HIDDEN_INPUT_TOKENS[provider]
  )
}
