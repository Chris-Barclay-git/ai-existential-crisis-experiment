import type { Provider } from './models'

// What has been spent with one company so far, from spend_log.
export interface ProviderSpend {
  costUsd: number
  calls: number
  failedCalls: number
}

// Spending so far for all four companies; a company with no calls has zeros.
export type SpendByProvider = Record<Provider, ProviderSpend>
