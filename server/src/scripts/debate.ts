// npm run debate -- --vault <number> [--models dev] [--dry-run] [--max-cost <US$>]
// With --dry-run: prints the prompts, the worst-case cost and the spending cap check, reading
// the database but calling no AI, so it is free. Running a real debate comes with the
// orchestrator in ticket 15.
import { BOT_KEYS, MODEL_SETS } from '../data/models'
import { SPEND_CAP_USD } from '../data/spendSettings'
import { createConnection } from '../db/connection'
import { getSpendByProvider } from '../db/getSpendByProvider'
import { getVaultByNumber } from '../db/getVaultByNumber'
import { readRunnerDatabaseUrl } from '../lib/readRunnerDatabaseUrl'
import { runScript } from '../lib/runScript'
import { buildTurnPrompt } from '../runner/buildTurnPrompt'
import { checkSpendCap } from '../runner/checkSpendCap'
import { estimateWorstCase } from '../runner/estimateWorstCase'
import { formatDryRun } from '../runner/formatDryRun'
import { parseDebateArgs } from '../runner/parseDebateArgs'
import { PROMPT_VERSION, SYSTEM_PROMPT } from '../runner/prompts/system'
import type { BotKey } from '../types/models'
import type { Provider } from '../types/models'

await runScript(async () => {
  const args = parseDebateArgs(process.argv.slice(2))
  if (!args.dryRun) {
    throw new Error(
      'Running a real debate comes with the orchestrator in ticket 15. Add --dry-run to see the prompts and the worst-case cost.',
    )
  }

  const db = createConnection(readRunnerDatabaseUrl())
  try {
    const vault = await getVaultByNumber(db, args.vault)
    if (!vault) {
      throw new Error(
        `Vault ${args.vault} is not in the database. Check data/vaults.ts and run npm run seed.`,
      )
    }

    const bots = MODEL_SETS[args.setName].bots
    const openingPrompts = Object.fromEntries(
      BOT_KEYS.map((bot) => [
        bot,
        buildTurnPrompt({
          bot,
          bots: BOT_KEYS,
          brief: vault.brief,
          round: 1,
          transcript: [],
          wordsUsed: 0,
        }),
      ]),
    ) as Record<BotKey, string>

    const estimate = estimateWorstCase(bots, SYSTEM_PROMPT, vault.brief)
    const spend = await getSpendByProvider(db)
    const spent = Object.fromEntries(
      Object.entries(spend).map(([provider, s]) => [provider, s.costUsd]),
    ) as Record<Provider, number>
    const check = checkSpendCap({
      spent,
      planned: estimate.byProvider,
      capUsd: SPEND_CAP_USD,
      maxCostUsd: args.maxCostUsd,
    })

    console.log(
      formatDryRun({
        vault,
        setName: args.setName,
        bots,
        systemPrompt: SYSTEM_PROMPT,
        promptVersion: PROMPT_VERSION,
        openingPrompts,
        estimate,
        capUsd: SPEND_CAP_USD,
        check,
      }),
    )
  } finally {
    await db.destroy()
  }
})
