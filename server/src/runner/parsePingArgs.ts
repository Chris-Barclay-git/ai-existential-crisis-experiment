import { BOT_KEYS, MODEL_SETS } from '../data/models'
import type { BotKey, ModelSetName } from '../types/models'
import type { PingArgs } from '../types/pingArgs'

const USAGE = `Usage: npm run debate:ping -- <${BOT_KEYS.join('|')}> [--models flagship|dev]`

// Reads the ping command's arguments: which bot, and which model set (flagship unless
// --models says otherwise). Anything it doesn't know is an error with the usage line, so a
// typo never quietly pings the wrong model.
export function parsePingArgs(args: string[]): PingArgs {
  let bot: BotKey | null = null
  let setName: ModelSetName = 'flagship'

  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === '--models') {
      i += 1
      const value = args[i]
      if (!value || !(value in MODEL_SETS)) {
        throw new Error(`Unknown model set "${value ?? ''}". ${USAGE}`)
      }
      setName = value as ModelSetName
    } else if (BOT_KEYS.includes(arg as BotKey) && bot === null) {
      bot = arg as BotKey
    } else {
      throw new Error(`Unexpected argument "${arg}". ${USAGE}`)
    }
  }

  if (bot === null) {
    throw new Error(`Say which bot to ping. ${USAGE}`)
  }
  return { bot, setName }
}
