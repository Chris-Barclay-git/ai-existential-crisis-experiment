import type { RoundKind } from './transcriptEntry'
import type { TurnReply } from './turn'

// One turn of a debate, ready to be saved: the fitted reply, what it cost and the exact
// prompt the bot saw.
export interface NewMessage {
  debateId: number
  participantId: number
  round: number // 1 to 3
  turn: number // order within the debate, from 1
  kind: RoundKind | 'no_reply'
  text: string // as shown; a closing turn ends with its Verdict line
  words: number
  wordsLeftAfter: number
  wasShortened: boolean
  verdict: string | null // closing turns only
  inputTokens: number
  outputTokens: number
  reasoningTokens: number | null
  costUsd: number
  finishReason: TurnReply['finishReason']
  promptText: string
  latencyMs: number
}
