import type { Provider } from './models'

// The most a whole debate could cost, per company and in all.
export interface CostEstimate {
  byProvider: Record<Provider, number> // US dollars
  totalUsd: number
  inputTokensPerCall: Record<Provider, number> // the largest prompt one call could send
}
