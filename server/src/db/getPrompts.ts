import type { Knex } from 'knex'
import type { DebatePrompts } from '../types/debatePrompts'
import { visibleStatuses } from './visibleStatuses'

// Loads everything the bots were sent in one debate, for "What this bot saw": the rules
// every bot got, and each turn's full prompt in turn order. Kept apart from getDebate
// because the prompts are long and most visitors never open them. Returns null when the
// debate doesn't exist or the site may not show it, the same as getDebate.
export async function getPrompts(
  db: Knex,
  id: number,
  showDrafts = false,
): Promise<DebatePrompts | null> {
  const debate = await db('debates')
    .where({ id })
    .whereIn('status', visibleStatuses(showDrafts))
    .first('system_prompt')
  if (!debate) {
    return null
  }

  const rows = await db('messages')
    .join('participants', 'participants.id', 'messages.participant_id')
    .where('messages.debate_id', id)
    .orderBy('messages.turn')
    .select(
      'messages.turn',
      'messages.round',
      'participants.bot_key',
      'messages.prompt_text',
    )

  return {
    systemPrompt: debate.system_prompt,
    turns: rows.map((row) => ({
      turn: row.turn,
      round: row.round,
      bot: row.bot_key,
      promptText: row.prompt_text,
    })),
  }
}
