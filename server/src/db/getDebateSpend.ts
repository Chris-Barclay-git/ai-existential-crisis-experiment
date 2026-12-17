import type { Knex } from 'knex'

// What one debate has cost so far in US dollars: every call logged against it, retries and
// failed calls included. Used to keep a run within --max-cost.
export async function getDebateSpend(
  db: Knex,
  debateId: number,
): Promise<number> {
  const [row] = await db('spend_log')
    .where({ debate_id: debateId })
    .sum({ cost: 'cost_usd' })
  return Number(row?.cost ?? 0)
}
