import type { ModelSetName } from './models'

// What `npm run debate` was asked to do: start a new debate on a vault, or resume one.
export interface DebateArgs {
  vault: number | null // the vault for a new debate
  resume: number | null // --resume: the debate to carry on
  setName: ModelSetName
  dryRun: boolean
  maxCostUsd: number | null // --max-cost: the most this run may cost in all
}
