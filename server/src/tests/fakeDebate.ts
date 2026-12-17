import type { Knex } from 'knex'
import { MODEL_SETS } from '../data/models'
import { createDebate } from '../db/createDebate'
import { getVaultByNumber } from '../db/getVaultByNumber'
import { loadDebate } from '../db/loadDebate'
import { migrate } from '../db/migrate'
import { seedVaults } from '../db/seeds/seedVaults'
import type { LoadedDebate } from '../types/loadedDebate'
import type { ReplyFunction, TurnReply, TurnRequest } from '../types/turn'

// Sets up the database with the vaults and one new dev debate on the given vault, and
// returns the debate as loaded. Safe to call again on the same database for a second
// debate. Shared by the turn, orchestrator and clean memory tests.
export async function startFakeDebate(
  db: Knex,
  vaultNumber = 11,
  systemPrompt = 'The rules.',
): Promise<LoadedDebate> {
  await migrate(db)
  await seedVaults(db)
  const vault = (await getVaultByNumber(db, vaultNumber))!
  const id = await createDebate(db, {
    vaultId: vault.id,
    setName: 'dev',
    bots: MODEL_SETS.dev.bots,
    systemPrompt,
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

// Sets up the database and adds a debate on Vault 11 already in the given state, for the
// publishing tests. Returns its id.
export async function addDebateIn(
  db: Knex,
  setName: 'flagship' | 'dev',
  status: 'running' | 'draft' | 'published',
  featured = false,
): Promise<number> {
  await migrate(db)
  await seedVaults(db)
  const vault = (await getVaultByNumber(db, 11))!
  const id = await createDebate(db, {
    vaultId: vault.id,
    setName,
    bots: MODEL_SETS[setName].bots,
    systemPrompt: 'The rules.',
    promptVersion: '2',
  })
  await db('debates')
    .where({ id })
    .update({
      status,
      featured,
      published_at:
        status === 'published' ? new Date('2026-12-18T09:00:00Z') : null,
    })
  return id
}
