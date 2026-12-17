import type { Knex } from 'knex'
import type { Provider } from '../types/models'
import type { SpendByProvider } from '../types/providerSpend'

// One company's totals as the database returns them. Postgres may send sums and counts
// as text, so they are turned into numbers below.
interface SpendRow {
  provider: string
  cost: number | string | null
  calls: number | string
  failed: number | string | null
}

// Adds up spend_log per company: every call ever made, including pings, retries and failed
// calls, because all of them cost money. The spending cap and `npm run spend` both use it.
export async function getSpendByProvider(db: Knex): Promise<SpendByProvider> {
  const rows: SpendRow[] = await db('spend_log')
    .select('provider')
    .sum({ cost: 'cost_usd' })
    .count({ calls: '*' })
    .sum({ failed: db.raw('case when succeeded then 0 else 1 end') })
    .groupBy('provider')

  const spend: SpendByProvider = {
    anthropic: { costUsd: 0, calls: 0, failedCalls: 0 },
    openai: { costUsd: 0, calls: 0, failedCalls: 0 },
    google: { costUsd: 0, calls: 0, failedCalls: 0 },
    xai: { costUsd: 0, calls: 0, failedCalls: 0 },
  }
  for (const row of rows) {
    spend[row.provider as Provider] = {
      costUsd: Number(row.cost),
      calls: Number(row.calls),
      failedCalls: Number(row.failed),
    }
  }
  return spend
}
