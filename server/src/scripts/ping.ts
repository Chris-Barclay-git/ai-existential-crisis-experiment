// npm run debate:ping -- <bot> [--models dev]: sends one bot a short test prompt and
// prints its reply, tokens, cost and time, so each provider can be checked before a real
// debate. Every ping is recorded in spend_log. This calls a real AI provider and costs a
// little money each time.
import { MODEL_SETS } from '../data/models'
import { createConnection } from '../db/connection'
import { readRunnerDatabaseUrl } from '../lib/readRunnerDatabaseUrl'
import { runScript } from '../lib/runScript'
import { createReplyFunction } from '../runner/adapters/createReplyFunction'
import { formatPingResult } from '../runner/formatPingResult'
import { parsePingArgs } from '../runner/parsePingArgs'
import { pingBot } from '../runner/pingBot'

await runScript(async () => {
  const { bot, setName } = parsePingArgs(process.argv.slice(2))
  const model = MODEL_SETS[setName].bots[bot]
  const reply = createReplyFunction(model)
  if (!reply) {
    throw new Error(
      `No ${model.provider} adapter yet for ${bot} (tickets 10 and 11)`,
    )
  }

  const db = createConnection(readRunnerDatabaseUrl())
  try {
    console.log(formatPingResult(await pingBot(db, bot, model, reply)))
  } finally {
    await db.destroy()
  }
})
