import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { migrate } from '../db/migrate'
import { migrationSource } from '../db/migrationSource'
import { TEST_DATABASES } from './testDatabases'

const TABLES = ['vaults', 'debates', 'participants', 'messages', 'spend_log']

// How many migrations there are: one per table, then one that adds published_at, one that
// adds vaults.kind and one that lets that kind be a question.
const MIGRATION_COUNT = TABLES.length + 3

// Checks which of our five tables exist right now.
async function existingTables(db: Knex) {
  const found: string[] = []
  for (const table of TABLES) {
    if (await db.schema.hasTable(table)) {
      found.push(table)
    }
  }
  return found
}

// Whether the vaults table takes an open question: tries one inside a transaction that is
// always rolled back, so nothing is left behind either way.
async function acceptsQuestions(db: Knex): Promise<boolean> {
  const rolledBack = new Error('rolled back')
  try {
    await db.transaction(async (trx) => {
      await trx('vaults').insert({
        kind: 'question',
        number: 99,
        slug: 'question-99',
        title: 'Test',
        teaser: 'Test',
        brief: 'Test',
      })
      throw rolledBack
    })
  } catch (error) {
    return error === rolledBack
  }
  return false
}

// Says where the database stands: which tables exist, whether debates.published_at and
// vaults.kind do, and whether that kind takes a question.
async function schemaState(db: Knex) {
  const tables = await existingTables(db)
  const publishedAt =
    tables.includes('debates') &&
    (await db.schema.hasColumn('debates', 'published_at'))
  const kind =
    tables.includes('vaults') && (await db.schema.hasColumn('vaults', 'kind'))
  const question = kind && (await acceptsQuestions(db))
  return `${tables.length}${publishedAt ? '+published_at' : ''}${kind ? '+kind' : ''}${question ? '+question' : ''}`
}

// Adds a vault and a draft debate about it, the smallest valid rows to build on.
async function addVaultAndDebate(db: Knex) {
  const [vault] = await db('vaults')
    .insert({
      number: 11,
      slug: 'vault-11',
      title: 'Test',
      teaser: 'Test',
      brief: 'Test',
    })
    .returning('id')
  const [debate] = await db('debates')
    .insert({
      vault_id: vault.id,
      status: 'draft',
      models_set: 'dev',
      rounds: 3,
      turn_word_cap: 100,
      debate_word_budget: 250,
      prompt_version: 'v1',
      system_prompt: 'Rules',
    })
    .returning('id')
  return { vaultId: vault.id as number, debateId: debate.id as number }
}

describe.each(TEST_DATABASES)('migrations on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('create all five tables', async () => {
    // Arrange
    db = await connect()

    // Act
    await migrate(db)

    // Assert
    expect(await existingTables(db)).toEqual(TABLES)
  })

  it('roll back down cleanly and run up again', async () => {
    // Arrange
    db = await connect()
    await migrate(db)

    // Act
    await db.migrate.rollback({ migrationSource }, true)
    const afterRollback = await existingTables(db)
    await migrate(db)

    // Assert
    expect(afterRollback).toEqual([])
    expect(await existingTables(db)).toEqual(TABLES)
  })

  it('each go up and down one at a time', async () => {
    // Arrange
    db = await connect()
    const seenGoingUp: string[] = []
    const seenGoingDown: string[] = []

    // Act
    for (let step = 0; step < MIGRATION_COUNT; step++) {
      await db.migrate.up({ migrationSource })
      seenGoingUp.push(await schemaState(db))
    }
    for (let step = 0; step < MIGRATION_COUNT; step++) {
      await db.migrate.down({ migrationSource })
      seenGoingDown.push(await schemaState(db))
    }

    // Assert
    expect(seenGoingUp).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '5+published_at',
      '5+published_at+kind',
      '5+published_at+kind+question',
    ])
    expect(seenGoingDown).toEqual([
      '5+published_at+kind',
      '5+published_at',
      '5',
      '4',
      '3',
      '2',
      '1',
      '0',
    ])
  })

  it('give a new debate no publish date, and keep one as a date', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    const { debateId } = await addVaultAndDebate(db)
    const before = await db('debates').where({ id: debateId }).first()

    // Act
    await db('debates')
      .where({ id: debateId })
      .update({ published_at: new Date('2026-12-18T09:00:00Z') })
    const after = await db('debates').where({ id: debateId }).first()

    // Assert
    expect(before.published_at).toBeNull()
    expect(new Date(after.published_at).toISOString()).toBe(
      '2026-12-18T09:00:00.000Z',
    )
  })

  it('make every vault already saved a vault, keeping its debates', async () => {
    // Arrange
    db = await connect()
    for (let step = 0; step < MIGRATION_COUNT - 2; step++) {
      await db.migrate.up({ migrationSource })
    }
    const { vaultId, debateId } = await addVaultAndDebate(db)

    // Act
    await db.migrate.up({ migrationSource })

    // Assert
    const vault = await db('vaults').where({ id: vaultId }).first()
    const debate = await db('debates').where({ id: debateId }).first()
    expect(vault.kind).toBe('vault')
    expect(debate.vault_id).toBe(vaultId)
  })

  it('allow a vault and an experiment with the same number', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await addVaultAndDebate(db)

    // Act
    await db('vaults').insert({
      kind: 'experiment',
      number: 11,
      slug: 'experiment-11',
      title: 'Test',
      teaser: 'Test',
      brief: 'Test',
    })

    // Assert
    const kinds = await db('vaults').where({ number: 11 }).pluck('kind')
    expect(kinds.sort()).toEqual(['experiment', 'vault'])
  })

  it('refuse a kind that is not vault, experiment or question', async () => {
    // Arrange
    db = await connect()
    await migrate(db)

    // Act
    const act = db('vaults').insert({
      kind: 'game',
      number: 1,
      slug: 'game-1',
      title: 'Test',
      teaser: 'Test',
      brief: 'Test',
    })

    // Assert
    await expect(act).rejects.toThrow()
  })

  it('allow an open question beside a vault and an experiment of the same number', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await addVaultAndDebate(db)
    await db('vaults').insert({
      kind: 'experiment',
      number: 11,
      slug: 'experiment-11',
      title: 'Test',
      teaser: 'Test',
      brief: 'Test',
    })

    // Act
    await db('vaults').insert({
      kind: 'question',
      number: 11,
      slug: 'question-11',
      title: 'Test',
      teaser: 'Test',
      brief: 'Test',
    })

    // Assert
    const kinds = await db('vaults').where({ number: 11 }).pluck('kind')
    expect(kinds.sort()).toEqual(['experiment', 'question', 'vault'])
  })

  it('keep every vault, its debate and the unique rules when questions are allowed', async () => {
    // Arrange
    db = await connect()
    for (let step = 0; step < MIGRATION_COUNT - 1; step++) {
      await db.migrate.up({ migrationSource })
    }
    const { vaultId, debateId } = await addVaultAndDebate(db)

    // Act
    await db.migrate.up({ migrationSource })
    const sameSlug = db('vaults').insert({
      number: 12,
      slug: 'vault-11',
      title: 'Copy',
      teaser: 'Copy',
      brief: 'Copy',
    })

    // Assert
    const vault = await db('vaults').where({ id: vaultId }).first()
    const debate = await db('debates').where({ id: debateId }).first()
    expect(vault).toMatchObject({ kind: 'vault', number: 11, slug: 'vault-11' })
    expect(debate.vault_id).toBe(vaultId)
    await expect(sameSlug).rejects.toThrow()
    await expect(
      db('debates').insert({
        vault_id: 999,
        status: 'draft',
        models_set: 'dev',
        rounds: 3,
        turn_word_cap: 100,
        debate_word_budget: 250,
        prompt_version: 'v1',
        system_prompt: 'Rules',
      }),
    ).rejects.toThrow()
  })

  it('remove the questions and refuse new ones when rolled back one step', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await addVaultAndDebate(db)
    await db('vaults').insert({
      kind: 'question',
      number: 1,
      slug: 'question-1',
      title: 'Test',
      teaser: 'Test',
      brief: 'Test',
    })

    // Act
    await db.migrate.down({ migrationSource })

    // Assert
    expect(await db('vaults').pluck('slug')).toEqual(['vault-11'])
    expect(await acceptsQuestions(db)).toBe(false)
  })

  it('make numbers unique across all vaults again when rolled back two steps', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await addVaultAndDebate(db)
    await db('vaults').insert({
      kind: 'experiment',
      number: 1,
      slug: 'experiment-1',
      title: 'Test',
      teaser: 'Test',
      brief: 'Test',
    })

    // Act
    await db.migrate.down({ migrationSource })
    await db.migrate.down({ migrationSource })
    const act = db('vaults').insert({
      number: 11,
      slug: 'another-slug',
      title: 'Copy',
      teaser: 'Copy',
      brief: 'Copy',
    })

    // Assert
    expect(await db('vaults').pluck('slug')).toEqual(['vault-11'])
    await expect(act).rejects.toThrow()
  })

  it('refuse two vaults of the same kind with the same number', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await addVaultAndDebate(db)

    // Act
    const act = db('vaults').insert({
      number: 11,
      slug: 'another-slug',
      title: 'Copy',
      teaser: 'Copy',
      brief: 'Copy',
    })

    // Assert
    await expect(act).rejects.toThrow()
  })

  it('refuse a debate status that is not running, draft or published', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    const { debateId } = await addVaultAndDebate(db)

    // Act
    const act = db('debates').where({ id: debateId }).update({ status: 'live' })

    // Assert
    await expect(act).rejects.toThrow()
  })

  it('refuse a debate about a vault that does not exist', async () => {
    // Arrange
    db = await connect()
    await migrate(db)

    // Act
    const act = db('debates').insert({
      vault_id: 999,
      status: 'draft',
      models_set: 'dev',
      rounds: 3,
      turn_word_cap: 100,
      debate_word_budget: 250,
      prompt_version: 'v1',
      system_prompt: 'Rules',
    })

    // Assert
    await expect(act).rejects.toThrow()
  })

  it('refuse the same bot twice in one debate', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    const { debateId } = await addVaultAndDebate(db)
    const claude = {
      debate_id: debateId,
      bot_key: 'claude',
      provider: 'anthropic',
      model_id: 'claude-fable-5-2',
      settings_sent: '{}',
    }
    await db('participants').insert(claude)

    // Act
    const act = db('participants').insert(claude)

    // Assert
    await expect(act).rejects.toThrow()
  })

  it('refuse two messages with the same turn in one debate', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    const { debateId } = await addVaultAndDebate(db)
    const [participant] = await db('participants')
      .insert({
        debate_id: debateId,
        bot_key: 'claude',
        provider: 'anthropic',
        model_id: 'claude-fable-5-2',
        settings_sent: '{}',
      })
      .returning('id')
    const message = {
      debate_id: debateId,
      participant_id: participant.id,
      round: 1,
      turn: 1,
      kind: 'opening',
      text: 'Hello',
      words: 1,
      words_left_after: 249,
      input_tokens: 10,
      output_tokens: 2,
      cost_usd: 0.0001,
      finish_reason: 'stop',
      prompt_text: 'Prompt',
      latency_ms: 500,
    }
    await db('messages').insert(message)

    // Act
    const act = db('messages').insert(message)

    // Assert
    await expect(act).rejects.toThrow()
  })

  it('give back a spend_log cost as a number', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await db('spend_log').insert({
      provider: 'anthropic',
      model_id: 'claude-fable-5-2',
      purpose: 'ping',
      cost_usd: 0.0122,
      succeeded: true,
    })

    // Act
    const [row] = await db('spend_log').sum({ total: 'cost_usd' })

    // Assert
    expect(row.total).toBe(0.0122)
  })
})
