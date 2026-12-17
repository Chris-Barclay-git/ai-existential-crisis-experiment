import type { Knex } from 'knex'
import type { SpendEntry } from '../types/spendEntry'

// Writes one row to spend_log for one call to an AI provider. Every call is logged,
// including pings, retries and failed calls, because the spending cap adds up this table.
// Returns the new row's id.
export async function logSpend(db: Knex, entry: SpendEntry): Promise<number> {
  const [row] = await db('spend_log')
    .insert({
      provider: entry.provider,
      model_id: entry.modelId,
      purpose: entry.purpose,
      debate_id: entry.debateId,
      input_tokens: entry.inputTokens,
      output_tokens: entry.outputTokens,
      reasoning_tokens: entry.reasoningTokens,
      cost_usd: entry.costUsd,
      succeeded: entry.succeeded,
    })
    .returning('id')
  return row.id
}
