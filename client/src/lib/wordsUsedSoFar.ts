import type { BotKey, Message } from '../types/debate'

// Works out how many of its words a bot has used by the last of these messages, from the
// words it had left after its latest turn. The chat passes only the messages shown so
// far, so a bot's bar fills as the replay plays. A bot that hasn't spoken yet has used 0.
export function wordsUsedSoFar(
  messages: Message[],
  bot: BotKey,
  budget: number,
): number {
  const latest = messages.findLast((message) => message.bot === bot)
  if (!latest) {
    return 0
  }
  return Math.min(budget, Math.max(0, budget - latest.wordsLeftAfter))
}
