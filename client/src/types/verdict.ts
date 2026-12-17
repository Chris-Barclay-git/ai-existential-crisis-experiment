import type { BotKey } from './debate'

// One bot's one-line verdict on a vault, from its closing turn.
export interface Verdict {
  bot: BotKey
  verdict: string | null // null when the bot gave none, shown as "No verdict"
}
