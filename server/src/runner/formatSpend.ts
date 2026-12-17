import { PROVIDER_NAMES } from '../data/spendSettings'
import type { Provider } from '../types/models'
import type { SpendByProvider } from '../types/providerSpend'

// Turns spending so far into the lines `npm run spend` prints: one line per company with
// its spend against the cap, its calls and failed calls, then the total.
export function formatSpend(spend: SpendByProvider, capUsd: number): string {
  const providers = Object.keys(spend) as Provider[]
  const width = Math.max(...providers.map((p) => PROVIDER_NAMES[p].length), 5)

  const lines = providers.map((provider) => {
    const { costUsd, calls, failedCalls } = spend[provider]
    const share = ((costUsd / capUsd) * 100).toFixed(1)
    const callWord = calls === 1 ? 'call' : 'calls'
    const failed = failedCalls > 0 ? `, ${failedCalls} failed` : ''
    return `${PROVIDER_NAMES[provider].padEnd(width)}  US$${costUsd.toFixed(4)} of US$${capUsd.toFixed(2)} (${share}%)  ${calls} ${callWord}${failed}`
  })

  const total = providers.reduce((sum, p) => sum + spend[p].costUsd, 0)
  return [
    'Spending so far, from spend_log:',
    ...lines,
    `${'Total'.padEnd(width)}  US$${total.toFixed(4)}`,
  ].join('\n')
}
