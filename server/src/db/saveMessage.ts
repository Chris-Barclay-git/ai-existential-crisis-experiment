import type { Knex } from 'knex'
import type { NewMessage } from '../types/newMessage'

// Saves one turn the moment it arrives, so a crash loses at most the turn in progress and
// --resume can carry on from the last saved turn. A debate has one message per turn, so
// saving the same turn twice is refused by the database. Returns the new message's id.
export async function saveMessage(
  db: Knex,
  message: NewMessage,
): Promise<number> {
  const [row] = await db('messages')
    .insert({
      debate_id: message.debateId,
      participant_id: message.participantId,
      round: message.round,
      turn: message.turn,
      kind: message.kind,
      text: message.text,
      words: message.words,
      words_left_after: message.wordsLeftAfter,
      was_shortened: message.wasShortened,
      verdict: message.verdict,
      input_tokens: message.inputTokens,
      output_tokens: message.outputTokens,
      reasoning_tokens: message.reasoningTokens,
      cost_usd: message.costUsd,
      finish_reason: message.finishReason,
      prompt_text: message.promptText,
      latency_ms: message.latencyMs,
    })
    .returning('id')
  return row.id
}
