import type { ModelSetName } from './models'

// One of the publishing commands, and the debate it is for.
export interface DebateCommand {
  action: 'publish' | 'unpublish' | 'feature'
  debateId: number
}

// What `npm run debate` was asked to do: start a new debate on a vault, resume one, or
// run a publishing command (then `command` is set and nothing else matters).
export interface DebateArgs {
  command: DebateCommand | null
  vault: number | null // the vault for a new debate
  resume: number | null // --resume: the debate to carry on
  setName: ModelSetName
  dryRun: boolean
  maxCostUsd: number | null // --max-cost: the most this run may cost in all
}
