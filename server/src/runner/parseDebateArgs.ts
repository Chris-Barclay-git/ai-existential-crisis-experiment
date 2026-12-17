import { MODEL_SETS } from '../data/models'
import type { DebateArgs } from '../types/debateArgs'
import type { ModelSetName } from '../types/models'

const USAGE = [
  'Usage: npm run debate -- --vault <number> [--models flagship|dev] [--dry-run] [--max-cost <US$>]',
  '   or: npm run debate -- --resume <debate id> [--max-cost <US$>]',
].join('\n')

// Reads a whole number given after a flag, or explains what was wrong.
function readId(flag: string, value: string): number {
  if (!/^\d+$/.test(value)) {
    throw new Error(`${flag} needs a number, not "${value}".\n${USAGE}`)
  }
  return Number(value)
}

// Reads the debate command's arguments. Anything it doesn't know is an error with the
// usage line, so a typo never starts a run that costs money. A resumed debate keeps the
// vault and models it started with, so --resume can't be mixed with --vault or --models.
// Whether the vault or debate exists is checked against the database afterwards.
export function parseDebateArgs(args: string[]): DebateArgs {
  let vault: number | null = null
  let resume: number | null = null
  let setName: ModelSetName = 'flagship'
  let modelsGiven = false
  let dryRun = false
  let maxCostUsd: number | null = null

  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === '--dry-run') {
      dryRun = true
      continue
    }
    if (!['--vault', '--resume', '--models', '--max-cost'].includes(arg)) {
      throw new Error(`Unexpected argument "${arg}".\n${USAGE}`)
    }

    i += 1
    const value = args[i] ?? ''
    if (arg === '--vault') {
      vault = readId('--vault', value)
    } else if (arg === '--resume') {
      resume = readId('--resume', value)
    } else if (arg === '--models') {
      if (!(value in MODEL_SETS)) {
        throw new Error(`Unknown model set "${value}".\n${USAGE}`)
      }
      setName = value as ModelSetName
      modelsGiven = true
    } else {
      const amount = Number(value)
      if (value === '' || !Number.isFinite(amount) || amount <= 0) {
        throw new Error(
          `--max-cost needs an amount in US dollars above 0, not "${value}".\n${USAGE}`,
        )
      }
      maxCostUsd = amount
    }
  }

  if (resume !== null && (vault !== null || modelsGiven || dryRun)) {
    throw new Error(
      `--resume carries on a debate with the vault and models it started with, so it takes only --max-cost.\n${USAGE}`,
    )
  }
  if (resume === null && vault === null) {
    throw new Error(`Say which vault to debate.\n${USAGE}`)
  }
  return { vault, resume, setName, dryRun, maxCostUsd }
}
