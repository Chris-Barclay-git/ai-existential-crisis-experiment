import type { BotKey } from './debate'

// Everything the bots were sent in one debate, as GET /api/debates/:id/prompts sends it:
// the rules every bot got, and each turn's full prompt. It matches the server's
// types/debatePrompts.ts.
export interface DebatePrompts {
  systemPrompt: string
  turns: {
    turn: number
    round: number
    bot: BotKey
    promptText: string
  }[]
}
