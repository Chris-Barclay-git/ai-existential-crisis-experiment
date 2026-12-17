// Thrown before a call that could take spending past the cap or --max-cost. The orchestrator
// catches it and stops the debate cleanly: everything said so far stays saved, and
// `--resume` finishes the debate later.
export class SpendCapReached extends Error {
  readonly reasons: string[]

  constructor(reasons: string[]) {
    super(`Stopped before the spending limit: ${reasons.join(' ')}`)
    this.name = 'SpendCapReached'
    this.reasons = reasons
  }
}
