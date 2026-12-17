import type { Provider } from './models'

// One call to an AI provider, as written to spend_log.
export interface SpendEntry {
  provider: Provider
  modelId: string
  purpose: 'debate' | 'retry' | 'ping'
  debateId: number | null // empty for pings
  inputTokens: number
  outputTokens: number
  reasoningTokens: number | null
  costUsd: number
  succeeded: boolean // false for a failed call, which may still have cost tokens
}
