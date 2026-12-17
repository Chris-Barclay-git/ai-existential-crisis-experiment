import { PROVIDER_NAMES } from '../data/spendSettings'
import type { Provider } from '../types/models'
import type { SpendCheck } from '../types/spendCheck'

// What the cap check needs to know, all in US dollars.
export interface SpendCapInput {
  spent: Record<Provider, number> // everything in spend_log so far
  planned: Record<Provider, number> // the most this run, or this call, could still cost
  capUsd: number // the most ever to be spent with each company
  maxCostUsd: number | null // --max-cost: the most this run may cost in all
  alreadyInRunUsd?: number // spent or committed by this run already, for --max-cost
}

const usd = (amount: number) => `US$${amount.toFixed(2)}`

// Decides whether a run, or the next call in one, may go ahead. It refuses when any company's
// spending so far plus the most this could cost would pass the cap, or when the run's
// total could pass --max-cost. A pure function, so the orchestrator can ask it before every
// call and the tests can try every case without a database.
export function checkSpendCap(input: SpendCapInput): SpendCheck {
  const reasons: string[] = []

  for (const provider of Object.keys(input.planned) as Provider[]) {
    const planned = input.planned[provider]
    if (planned === 0) {
      continue
    }
    const spent = input.spent[provider] ?? 0
    if (spent + planned > input.capUsd) {
      reasons.push(
        `${PROVIDER_NAMES[provider]}: ${usd(spent)} spent + up to ${usd(planned)} for this run would pass the ${usd(input.capUsd)} cap.`,
      )
    }
  }

  const total =
    (input.alreadyInRunUsd ?? 0) +
    Object.values(input.planned).reduce((sum, cost) => sum + cost, 0)
  if (input.maxCostUsd !== null && total > input.maxCostUsd) {
    reasons.push(
      `This run could cost up to ${usd(total)}, more than --max-cost ${usd(input.maxCostUsd)}.`,
    )
  }

  return { allowed: reasons.length === 0, reasons }
}
