import type { BotKey } from './models'
import type { NewMessage } from './newMessage'

// One finished turn, as saved, for the orchestrator and for printing.
export interface TurnResult extends Pick<
  NewMessage,
  | 'round'
  | 'turn'
  | 'kind'
  | 'text'
  | 'words'
  | 'wordsLeftAfter'
  | 'wasShortened'
  | 'verdict'
  | 'costUsd'
  | 'latencyMs'
  | 'finishReason'
> {
  bot: BotKey
  error: string | null // why the bot didn't reply, when it didn't
}
