import { MODEL_SETS } from '../data/models'
import type { DebateArgs, DebateCommand } from '../types/debateArgs'
import type { ModelSetName } from '../types/models'
import type { VaultKind } from '../types/vaultKind'

const USAGE = [
  'Usage: npm run debate -- --vault|--experiment|--question <number> [--models flagship|dev] [--dry-run] [--max-cost <US$>]',
  '   or: npm run debate -- --resume <debate id> [--max-cost <US$>]',
  '   or: npm run debate -- --publish|--unpublish|--feature <debate id>',
].join('\n')

// The publishing commands, each with the action it stands for.
const COMMANDS: Record<string, DebateCommand['action']> = {
  '--publish': 'publish',
  '--unpublish': 'unpublish',
  '--feature': 'feature',
}

// The flags that choose what a new debate is about, and the kind each one stands for.
const SUBJECTS: Record<string, VaultKind> = {
  '--vault': 'vault',
  '--experiment': 'experiment',
  '--question': 'question',
}

// Reads a whole number given after a flag, or explains what was wrong.
function readId(flag: string, value: string): number {
  if (!/^\d+$/.test(value)) {
    throw new Error(`${flag} needs a number, not "${value}".\n${USAGE}`)
  }
  return Number(value)
}

// Reads the debate command's arguments. Anything it doesn't know is an error with the
// usage line, so a typo never starts a run that costs money. A resumed debate keeps the
// vault and models it started with, so --resume can't be mixed with --vault, --experiment,
// --question or --models. A debate is about one vault, one experiment or one question,
// never more. Whether it exists is checked against the database afterwards. A publishing
// command takes a debate id and nothing else, so it can't be mixed with a run.
export function parseDebateArgs(args: string[]): DebateArgs {
  const commandFlag = args.find((arg) => arg in COMMANDS)
  if (commandFlag) {
    if (args[0] !== commandFlag || args.length > 2) {
      throw new Error(
        `${commandFlag} takes a debate id and nothing else.\n${USAGE}`,
      )
    }
    return {
      command: {
        action: COMMANDS[commandFlag],
        debateId: readId(commandFlag, args[1] ?? ''),
      },
      vault: null,
      vaultKind: 'vault',
      resume: null,
      setName: 'flagship',
      dryRun: false,
      maxCostUsd: null,
    }
  }

  let vault: number | null = null
  let vaultKind: VaultKind = 'vault'
  let subjects = 0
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
    if (
      !(arg in SUBJECTS) &&
      !['--resume', '--models', '--max-cost'].includes(arg)
    ) {
      throw new Error(`Unexpected argument "${arg}".\n${USAGE}`)
    }

    i += 1
    const value = args[i] ?? ''
    if (arg in SUBJECTS) {
      vault = readId(arg, value)
      vaultKind = SUBJECTS[arg]
      subjects += 1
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

  if (subjects > 1) {
    throw new Error(
      `Give one --vault, --experiment or --question, not two of them or one twice.\n${USAGE}`,
    )
  }
  if (resume !== null && (vault !== null || modelsGiven || dryRun)) {
    throw new Error(
      `--resume carries on a debate with the vault and models it started with, so it takes only --max-cost.\n${USAGE}`,
    )
  }
  if (resume === null && vault === null) {
    throw new Error(
      `Say which vault, experiment or question to debate.\n${USAGE}`,
    )
  }
  return {
    command: null,
    vault,
    vaultKind,
    resume,
    setName,
    dryRun,
    maxCostUsd,
  }
}
