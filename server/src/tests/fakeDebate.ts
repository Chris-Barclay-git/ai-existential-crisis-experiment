import type { Knex } from 'knex'
import { MODEL_SETS } from '../data/models'
import { createDebate } from '../db/createDebate'
import { getVaultByNumber } from '../db/getVaultByNumber'
import { loadDebate } from '../db/loadDebate'
import { migrate } from '../db/migrate'
import { seedVaults } from '../db/seeds/seedVaults'
import type { LoadedDebate } from '../types/loadedDebate'
import type { ReplyFunction, TurnReply, TurnRequest } from '../types/turn'

// Sets up a fresh database with the vaults and one new dev debate on the given vault, and
// returns the debate as loaded. Shared by the turn and orchestrator tests.
export async function startFakeDebate(
  db: Knex,
  vaultNumber = 11,
): Promise<LoadedDebate> {
  await migrate(db)
  await seedVaults(db)
  const vault = (await getVaultByNumber(db, vaultNumber))!
  const id = await createDebate(db, {
    vaultId: vault.id,
    setName: 'dev',
    bots: MODEL_SETS.dev.bots,
    systemPrompt: 'The rules.',
    promptVersion: '1',
  })
  return (await loadDebate(db, id))!
}

// A plain reply with the given text, shaped like any adapter's.
export function replyWith(
  text: string,
  overrides: Partial<TurnReply> = {},
): TurnReply {
  return {
    text,
    inputTokens: 1000,
    outputTokens: 150,
    reasoningTokens: 50,
    finishReason: 'stop',
    settingsSent: { model: 'fake', max_tokens: 4000 },
    ...overrides,
  }
}

// A fake model that answers each call with the next step of its script: a reply, or an
// error to throw. It records every request it was sent.
export function scriptedModel(steps: (TurnReply | Error)[]) {
  const requests: TurnRequest[] = []
  const reply: ReplyFunction = async (request) => {
    requests.push(request)
    const step = steps[requests.length - 1] ?? steps.at(-1)
    if (step instanceof Error) {
      throw step
    }
    return step!
  }
  return { reply, requests }
}

// Makes text of exactly `count` words.
export function words(count: number, word = 'word'): string {
  return Array.from({ length: count }, () => word).join(' ')
}
