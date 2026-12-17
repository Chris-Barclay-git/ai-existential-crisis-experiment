import type { BotKey } from './models'

// The three rounds of a debate, in order.
export type RoundKind = 'opening' | 'rebuttal' | 'closing'

// One earlier message, as the next bot is shown it.
export interface TranscriptEntry {
  round: number // 1 to 3
  bot: BotKey
  kind: RoundKind | 'no_reply'
  text: string // the saved reply, without its verdict
  verdict: string | null // closing turns only
}
