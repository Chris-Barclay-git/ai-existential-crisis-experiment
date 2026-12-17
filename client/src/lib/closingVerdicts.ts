import type { Message, Participant } from '../types/debate'
import type { Verdict } from '../types/verdict'

// Each bot's one-line verdict from the debate's last round, in the same bot order as the
// home page slideshow. A bot that missed its closing turn or gave no verdict has null.
// Empty while the last round hasn't been reached, such as in a debate still running.
export function closingVerdicts(
  messages: Message[],
  participants: Participant[],
  rounds: number,
): Verdict[] {
  const closing = messages.filter((message) => message.round === rounds)
  if (closing.length === 0) {
    return []
  }
  return participants.map(({ bot }) => ({
    bot,
    verdict: closing.find((message) => message.bot === bot)?.verdict ?? null,
  }))
}
