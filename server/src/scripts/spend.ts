// npm run spend: prints what has been spent with each company so far, from spend_log,
// against the spending cap. Reads the database only; calls no AI.
import { SPEND_CAP_USD } from '../data/spendSettings'
import { createConnection } from '../db/connection'
import { getSpendByProvider } from '../db/getSpendByProvider'
import { readRunnerDatabaseUrl } from '../lib/readRunnerDatabaseUrl'
import { runScript } from '../lib/runScript'
import { formatSpend } from '../runner/formatSpend'

await runScript(async () => {
  const db = createConnection(readRunnerDatabaseUrl())
  try {
    console.log(formatSpend(await getSpendByProvider(db), SPEND_CAP_USD))
  } finally {
    await db.destroy()
  }
})
