import { BOTS } from '../data/bots'
import type { Message } from '../types/debate'

// What a screen reader says when a message appears in the replay: who spoke and what
// they said, or that they missed the turn.
export function announceMessage(message: Message): string {
  const name = BOTS[message.bot].name
  if (message.kind === 'no_reply') {
    return `${name} did not reply this turn.`
  }
  return `${name}: ${message.text.replace(/\s+/g, ' ').trim()}`
}
