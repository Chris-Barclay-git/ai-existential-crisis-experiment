import { MODEL_SETS } from '../data/models'
import type { DebateArgs } from '../types/debateArgs'
import type { ModelSetName } from '../types/models'

const USAGE =
  'Usage: npm run debate -- --vault <number> [--models flagship|dev] [--dry-run] [--max-cost <US$>]'

// Reads the debate command's arguments. Anything it doesn't know is an error with the
// usage line, so a typo never starts a run that costs money. Whether the vault exists is
// checked against the database afterwards.
export function parseDebateArgs(args: string[]): DebateArgs {
  let vault: number | null = null
  let setName: ModelSetName = 'flagship'
  let dryRun = false
  let maxCostUsd: number | null = null

  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === '--dry-run') {
      dryRun = true
      continue
    }
    if (arg !== '--vault' && arg !== '--models' && arg !== '--max-cost') {
      throw new Error(`Unexpected argument "${arg}". ${USAGE}`)
    }

    i += 1
    const value = args[i] ?? ''
    if (arg === '--vault') {
      if (!/^\d+$/.test(value)) {
        throw new Error(
          `--vault needs a vault number, not "${value}". ${USAGE}`,
        )
      }
      vault = Number(value)
    } else if (arg === '--models') {
      if (!(value in MODEL_SETS)) {
        throw new Error(`Unknown model set "${value}". ${USAGE}`)
      }
      setName = value as ModelSetName
    } else {
      const amount = Number(value)
      if (value === '' || !Number.isFinite(amount) || amount <= 0) {
        throw new Error(
          `--max-cost needs an amount in US dollars above 0, not "${value}". ${USAGE}`,
        )
      }
      maxCostUsd = amount
    }
  }

  if (vault === null) {
    throw new Error(`Say which vault to debate. ${USAGE}`)
  }
  return { vault, setName, dryRun, maxCostUsd }
}
