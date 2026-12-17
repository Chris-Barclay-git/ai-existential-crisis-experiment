import type { BotKey } from './models'

// Everything the bots were sent in one debate, for "What this bot saw": the rules every
// bot got, and each turn's full prompt.
export interface DebatePrompts {
  systemPrompt: string
  turns: {
    turn: number
    round: number
    bot: BotKey
    promptText: string
  }[]
}
