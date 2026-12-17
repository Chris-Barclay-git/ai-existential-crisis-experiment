import type { Knex } from 'knex'

// One company's totals as the database returns them. Postgres may send sums as text, and
// a sum of nothing comes back empty, so they are turned into numbers below.
interface TotalsRow {
  provider: string
  input: number | string | null
  output: number | string | null
  reasoning: number | string | null
  cost: number | string | null
}

// Marks a debate as finished: a draft for Chris to read before publishing, with the time it
// finished and its real totals. Totals come from spend_log, so they include retries and
// failed calls, not just the turns that were saved. Output tokens include hidden thinking,
// which is billed as output. Each company has one bot per debate, so its spend_log rows
// for the debate are that bot's.
export async function finishDebate(db: Knex, id: number): Promise<void> {
  const rows: TotalsRow[] = await db('spend_log')
    .where({ debate_id: id })
    .select('provider')
    .sum({ input: 'input_tokens' })
    .sum({ output: 'output_tokens' })
    .sum({ reasoning: 'reasoning_tokens' })
    .sum({ cost: 'cost_usd' })
    .groupBy('provider')

  const totals = rows.map((row) => ({
    provider: row.provider as string,
    input: Number(row.input ?? 0),
    output: Number(row.output ?? 0) + Number(row.reasoning ?? 0),
    cost: Number(row.cost ?? 0),
  }))

  await db.transaction(async (trx) => {
    for (const total of totals) {
      await trx('participants')
        .where({ debate_id: id, provider: total.provider })
        .update({
          input_tokens: total.input,
          output_tokens: total.output,
          estimated_cost_usd: total.cost,
        })
    }
    await trx('debates')
      .where({ id })
      .update({
        status: 'draft',
        finished_at: trx.fn.now(),
        input_tokens: totals.reduce((sum, t) => sum + t.input, 0),
        output_tokens: totals.reduce((sum, t) => sum + t.output, 0),
        estimated_cost_usd: totals.reduce((sum, t) => sum + t.cost, 0),
      })
  })
}
