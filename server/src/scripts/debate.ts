// npm run debate -- --vault|--experiment <number> [--models dev] [--dry-run] [--max-cost <US$>]
// npm run debate -- --resume <debate id> [--max-cost <US$>]
// npm run debate -- --publish|--unpublish|--feature <debate id>
// Runs a new debate on a vault or experiment and saves it as a draft, printing each turn as it happens;
// or, with --resume, finishes a debate that stopped. A real run calls the AI companies and
// costs money. With --dry-run it prints the prompts, the worst-case cost and the spending
// cap check instead, reading the database but calling no AI, so it is free. The publishing
// commands change only a debate's status, date or featured flag, and call no AI either.
import type { Knex } from 'knex'
import { BOT_KEYS, MODEL_SETS } from '../data/models'
import { SPEND_CAP_USD } from '../data/spendSettings'
import { createConnection } from '../db/connection'
import { createDebate } from '../db/createDebate'
import { featureDebate } from '../db/featureDebate'
import { getSpendByProvider } from '../db/getSpendByProvider'
import { getVaultByNumber } from '../db/getVaultByNumber'
import { loadDebate } from '../db/loadDebate'
import { publishDebate } from '../db/publishDebate'
import { unpublishDebate } from '../db/unpublishDebate'
import { readRunnerDatabaseUrl } from '../lib/readRunnerDatabaseUrl'
import { vaultLabel } from '../lib/vaultLabel'
import { runScript } from '../lib/runScript'
import { createReplyFunction } from '../runner/adapters/createReplyFunction'
import { buildTurnPrompt } from '../runner/buildTurnPrompt'
import { checkSpendCap } from '../runner/checkSpendCap'
import { estimateWorstCase } from '../runner/estimateWorstCase'
import { formatDryRun } from '../runner/formatDryRun'
import { formatPublishResult } from '../runner/formatPublishResult'
import { formatTurn } from '../runner/formatTurn'
import { orchestrate } from '../runner/orchestrate'
import { parseDebateArgs } from '../runner/parseDebateArgs'
import { PROMPT_SETS } from '../runner/prompts/promptSets'
import type { DebateArgs, DebateCommand } from '../types/debateArgs'
import type { BotKey, Provider } from '../types/models'
import type { ReplyFunction } from '../types/turn'

// Plays a debate, or the rest of it, with each bot's real adapter, and says how it ended.
async function play(db: Knex, debateId: number, maxCostUsd: number | null) {
  const debate = (await loadDebate(db, debateId))!
  const replies = Object.fromEntries(
    debate.participants.map((p) => [p.bot, createReplyFunction(p)]),
  ) as Record<BotKey, ReplyFunction>
  const started = Date.now()

  const outcome = await orchestrate({
    db,
    debateId,
    replies,
    capUsd: SPEND_CAP_USD,
    maxCostUsd,
    onTurn: (result) => console.log(formatTurn(result)),
  })

  const minutes = ((Date.now() - started) / 60_000).toFixed(1)
  if (outcome.status === 'stopped') {
    console.log(
      [
        `Debate ${debateId} stopped before a spending limit, after ${minutes} minutes:`,
        ...outcome.reasons.map((reason) => `- ${reason}`),
        `Everything said so far is saved. To finish it: npm run debate -- --resume ${debateId}`,
      ].join('\n'),
    )
    return
  }
  const saved = await db('debates').where({ id: debateId }).first()
  console.log(
    `Debate ${debateId} finished in ${minutes} minutes and is saved as a draft. It cost US$${Number(saved.estimated_cost_usd).toFixed(4)}, retries and failed calls included.`,
  )
}

// Starts a new debate after checking its worst case against the spending cap, or with
// --dry-run shows what it would send and could cost without calling any AI.
async function start(db: Knex, args: DebateArgs) {
  const vault = await getVaultByNumber(db, args.vault!, args.vaultKind)
  if (!vault) {
    const file = {
      vault: 'data/vaults.ts',
      experiment: 'data/experiments.ts',
      question: 'data/questions.ts',
    }[args.vaultKind]
    throw new Error(
      `${vaultLabel(args.vaultKind, args.vault!)} is not in the database. Check ${file} and run npm run seed.`,
    )
  }

  const bots = MODEL_SETS[args.setName].bots
  const prompts = PROMPT_SETS[vault.kind]
  const estimate = estimateWorstCase(bots, prompts.systemPrompt, vault.brief)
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

  if (args.dryRun) {
    const openingPrompts = Object.fromEntries(
      BOT_KEYS.map((bot) => [
        bot,
        buildTurnPrompt({
          bot,
          bots: BOT_KEYS,
          kind: vault.kind,
          brief: vault.brief,
          round: 1,
          transcript: [],
          wordsUsed: 0,
        }),
      ]),
    ) as Record<BotKey, string>
    console.log(
      formatDryRun({
        vault,
        setName: args.setName,
        bots,
        systemPrompt: prompts.systemPrompt,
        promptVersion: prompts.version,
        openingPrompts,
        estimate,
        capUsd: SPEND_CAP_USD,
        check,
      }),
    )
    return
  }

  if (!check.allowed) {
    throw new Error(
      [
        'This run could pass a spending limit, so it did not start:',
        ...check.reasons,
      ].join('\n- '),
    )
  }
  const debateId = await createDebate(db, {
    vaultId: vault.id,
    setName: args.setName,
    bots,
    systemPrompt: prompts.systemPrompt,
    promptVersion: prompts.version,
  })
  console.log(
    `Debate ${debateId} started: ${vaultLabel(vault.kind, vault.number)}, "${vault.title}", ${args.setName} models, prompt version ${prompts.version}. Worst case US$${estimate.totalUsd.toFixed(2)}.\n`,
  )
  await play(db, debateId, args.maxCostUsd)
}

// What each publishing command calls.
const COMMAND_FUNCTIONS = {
  publish: (db: Knex, id: number) => publishDebate(db, id),
  unpublish: unpublishDebate,
  feature: featureDebate,
}

// Runs a publishing command and says what it did. A refusal is thrown with its reason.
async function runCommand(db: Knex, command: DebateCommand) {
  const debate = await COMMAND_FUNCTIONS[command.action](db, command.debateId)
  console.log(formatPublishResult(command.action, debate))
}

await runScript(async () => {
  const args = parseDebateArgs(process.argv.slice(2))
  const db = createConnection(readRunnerDatabaseUrl())
  try {
    if (args.command) {
      await runCommand(db, args.command)
      return
    }
    if (args.resume === null) {
      await start(db, args)
      return
    }
    const debate = await loadDebate(db, args.resume)
    if (!debate) {
      throw new Error(`There is no debate ${args.resume}.`)
    }
    console.log(
      `Resuming debate ${debate.id} (${vaultLabel(debate.vaultKind, debate.vaultNumber)}, ${debate.setName} models): ${debate.turns.length} of 12 turns saved.\n`,
    )
    await play(db, debate.id, args.maxCostUsd)
  } finally {
    await db.destroy()
  }
})
