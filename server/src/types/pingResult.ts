import type { BotKey, Provider } from './models'
import type { TurnReply } from './turn'

// What one ping found out, for printing.
export interface PingResult {
  bot: BotKey
  provider: Provider
  modelId: string
  reply: TurnReply | null // null when the call failed
  error: string | null // why it failed, when it did
  words: number
  costUsd: number
  latencyMs: number
  spendLogId: number
}
