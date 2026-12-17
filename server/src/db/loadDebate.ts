import type { Knex } from 'knex'
import { BOT_KEYS } from '../data/models'
import type { LoadedDebate } from '../types/loadedDebate'
import type { BotKey, ModelSetName, Provider } from '../types/models'
import type { TranscriptEntry } from '../types/transcriptEntry'

// Loads one debate as saved so far: its vault's brief, its rules, its bots and every turn
// saved so far, or null if there is no such debate. Everything comes from this debate's
// own rows, found by its id, so one debate can never see another's messages.
export async function loadDebate(
  db: Knex,
  id: number,
): Promise<LoadedDebate | null> {
  const debate = await db('debates')
    .join('vaults', 'vaults.id', 'debates.vault_id')
    .where('debates.id', id)
    .first(
      'debates.id',
      'debates.status',
      'debates.models_set',
      'debates.system_prompt',
      'debates.prompt_version',
      'vaults.kind',
      'vaults.number',
      'vaults.brief',
    )
  if (!debate) {
    return null
  }

  const participants = await db('participants')
    .where({ debate_id: id })
    .select('id', 'bot_key', 'provider', 'model_id')
  const turns = await db('messages')
    .join('participants', 'participants.id', 'messages.participant_id')
    .where('messages.debate_id', id)
    .orderBy('messages.turn')
    .select(
      'messages.round',
      'messages.turn',
      'messages.kind',
      'messages.text',
      'messages.words',
      'participants.bot_key',
    )

  return {
    id: debate.id,
    status: debate.status,
    setName: debate.models_set as ModelSetName,
    vaultKind: debate.kind,
    vaultNumber: debate.number,
    brief: debate.brief,
    systemPrompt: debate.system_prompt,
    promptVersion: debate.prompt_version,
    participants: participants
      .map((p) => ({
        id: p.id as number,
        bot: p.bot_key as BotKey,
        provider: p.provider as Provider,
        modelId: p.model_id as string,
      }))
      .sort((a, b) => BOT_KEYS.indexOf(a.bot) - BOT_KEYS.indexOf(b.bot)),
    turns: turns.map((t) => ({
      round: t.round,
      turn: t.turn,
      bot: t.bot_key as BotKey,
      kind: t.kind as TranscriptEntry['kind'],
      text: t.text,
      words: t.words,
    })),
  }
}
