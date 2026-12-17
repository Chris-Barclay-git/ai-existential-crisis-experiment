import type { ModelSetName } from './models'
import type { VaultKind } from './vaultKind'

// One of the publishing commands, and the debate it is for.
export interface DebateCommand {
  action: 'publish' | 'unpublish' | 'feature'
  debateId: number
}

// What `npm run debate` was asked to do: start a new debate on a vault, experiment or
// question, resume one, or run a publishing command (then `command` is set and nothing
// else matters).
export interface DebateArgs {
  command: DebateCommand | null
  vault: number | null // the vault's, experiment's or question's number, for a new debate
  vaultKind: VaultKind // --vault, --experiment or --question
  resume: number | null // --resume: the debate to carry on
  setName: ModelSetName
  dryRun: boolean
  maxCostUsd: number | null // --max-cost: the most this run may cost in all
}
