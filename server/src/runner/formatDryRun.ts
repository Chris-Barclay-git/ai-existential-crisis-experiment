import { MAX_TOKENS, RETRY_MAX_TOKENS } from '../data/debateSettings'
import { BOT_NAMES } from '../data/models'
import { PROVIDER_NAMES } from '../data/spendSettings'
import type { CostEstimate } from '../types/costEstimate'
import type { BotKey, BotModel, ModelSetName, Provider } from '../types/models'
import type { SavedVault } from '../types/savedVault'
import type { SpendCheck } from '../types/spendCheck'
import { vaultLabel } from '../lib/vaultLabel'

// Everything a dry run shows.
export interface DryRun {
  vault: SavedVault
  setName: ModelSetName
  bots: Record<BotKey, BotModel>
  systemPrompt: string
  promptVersion: string
  openingPrompts: Record<BotKey, string>
  estimate: CostEstimate
  capUsd: number
  check: SpendCheck
}

const usd = (amount: number) => `US$${amount.toFixed(2)}`

// Turns a dry run into what `npm run debate -- --dry-run` prints: the rules, each bot's
// round 1 prompt, the worst-case cost per company and whether the spending cap allows the
// run. Later rounds' prompts depend on the replies, so they can't be shown in advance.
export function formatDryRun(run: DryRun): string {
  const botKeys = Object.keys(run.bots) as BotKey[]
  const providers = Object.keys(run.estimate.byProvider) as Provider[]
  const width = Math.max(...providers.map((p) => PROVIDER_NAMES[p].length), 5)
  const fmt = (n: number) => n.toLocaleString('en-US')

  const prompts = botKeys.flatMap((bot) => [
    `--- Round 1 prompt for ${BOT_NAMES[bot]} (${run.bots[bot].modelId}) ---`,
    run.openingPrompts[bot],
    '',
  ])
  const costs = providers.map(
    (p) =>
      `${PROVIDER_NAMES[p].padEnd(width)}  ${usd(run.estimate.byProvider[p])}`,
  )
  const verdict = run.check.allowed
    ? ['Allowed: this run stays under every limit.']
    : ['Refused:', ...run.check.reasons.map((reason) => `- ${reason}`)]

  return [
    `Dry run: ${vaultLabel(run.vault.kind, run.vault.number)}, "${run.vault.title}", ${run.setName} models. No AI is called.`,
    '',
    `--- System prompt (version ${run.promptVersion}) ---`,
    run.systemPrompt,
    '',
    ...prompts,
    'Later rounds add the debate so far, so their prompts depend on the replies.',
    '',
    `--- Worst case for this run: every turn uses its ${fmt(MAX_TOKENS)}-token ceiling, comes back empty, and its retry uses ${fmt(RETRY_MAX_TOKENS)} ---`,
    ...costs,
    `${'Total'.padEnd(width)}  ${usd(run.estimate.totalUsd)}`,
    '',
    `--- Spending cap (${usd(run.capUsd)} per company, counting everything in spend_log) ---`,
    ...verdict,
  ].join('\n')
}
