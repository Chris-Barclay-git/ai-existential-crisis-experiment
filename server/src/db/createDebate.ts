import type { Knex } from 'knex'
import { DEBATE_WORD_BUDGET, TURN_WORD_CAP } from '../data/debateSettings'
import { BOT_KEYS } from '../data/models'
import { ROUND_KINDS } from '../runner/prompts/turnInstructions'
import type { BotKey, BotModel, ModelSetName } from '../types/models'

// What a new debate is made from.
export interface NewDebate {
  vaultId: number
  setName: ModelSetName
  bots: Record<BotKey, BotModel>
  systemPrompt: string
  promptVersion: string
}

// Starts a new debate: one debate row, marked running, with the rules, budgets and prompt
// version it uses, and one participant row per bot with its exact model. Both are written
// together or not at all. Returns the new debate's id.
export async function createDebate(
  db: Knex,
  debate: NewDebate,
): Promise<number> {
  return db.transaction(async (trx) => {
    const [row] = await trx('debates')
      .insert({
        vault_id: debate.vaultId,
        status: 'running',
        models_set: debate.setName,
        rounds: ROUND_KINDS.length,
        turn_word_cap: TURN_WORD_CAP,
        debate_word_budget: DEBATE_WORD_BUDGET,
        prompt_version: debate.promptVersion,
        system_prompt: debate.systemPrompt,
      })
      .returning('id')

    await trx('participants').insert(
      BOT_KEYS.map((bot) => ({
        debate_id: row.id,
        bot_key: bot,
        provider: debate.bots[bot].provider,
        model_id: debate.bots[bot].modelId,
        temperature: null, // no bot is sent a temperature
        settings_sent: '{}', // filled in from the first reply
      })),
    )
    return row.id as number
  })
}
