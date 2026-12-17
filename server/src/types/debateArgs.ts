import type { ModelSetName } from './models'

// What `npm run debate` was asked to do.
export interface DebateArgs {
  vault: number
  setName: ModelSetName
  dryRun: boolean
  maxCostUsd: number | null // --max-cost: the most this run may cost in all
}
