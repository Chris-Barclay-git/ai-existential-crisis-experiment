import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { MODEL_SETS } from '../data/models'
import { getDebate } from '../db/getDebate'
import { publishDebate } from '../db/publishDebate'
import { addDebateIn, playFakeDebate } from './fakeDebate'
import { TEST_DATABASES } from './testDatabases'

const PUBLISHED_AT = new Date('2026-12-20T03:00:00Z')

// Adds a flagship debate on Vault 11, plays it with fake bots and publishes it.
async function publishedDebate(
  db: Knex,
  refuseRebuttal: ('grok' | 'gpt')[] = [],
) {
  const id = await addDebateIn(db, 'flagship', 'running')
  await playFakeDebate(db, id, {}, refuseRebuttal)
  await publishDebate(db, id, () => PUBLISHED_AT)
  return id
}

describe.each(TEST_DATABASES)('getDebate on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('gives the debate, its vault and brief, and its dates as ISO text', async () => {
    // Arrange
    db = await connect()
    const id = await publishedDebate(db)

    // Act
    const view = (await getDebate(db, id))!

    // Assert
    expect(view.debate).toMatchObject({
      id,
      status: 'published',
      promptVersion: '2',
      setName: 'flagship',
      rounds: 3,
      turnWordCap: 100,
      debateWordBudget: 250,
      publishedAt: '2026-12-20T03:00:00.000Z',
    })
    expect(view.debate.startedAt).toMatch(/^\d{4}-\d\d-\d\dT.*Z$/)
    expect(view.debate.finishedAt).toMatch(/^\d{4}-\d\d-\d\dT.*Z$/)
    expect(view.vault).toMatchObject({ number: 11, slug: 'vault-11' })
    expect(view.vault.brief.length).toBeGreaterThan(50)
  })

  it('gives each bot in order with its exact model, settings sent, prices and stats', async () => {
    // Arrange
    db = await connect()
    const id = await publishedDebate(db)

    // Act
    const view = (await getDebate(db, id))!

    // Assert
    expect(view.participants.map((p) => p.bot)).toEqual([
      'claude',
      'gpt',
      'gemini',
      'grok',
    ])
    const claude = view.participants[0]
    expect(claude.modelId).toBe(MODEL_SETS.flagship.bots.claude.modelId)
    expect(claude.settingsSent).toEqual({ model: 'fake', max_tokens: 4000 })
    expect(claude.prices).toEqual({
      inputPerMillion: 8,
      outputPerMillion: 40,
      checkedOn: '2026-12-17',
    })
    const own = view.messages.filter((m) => m.bot === 'claude')
    expect(claude.stats).toMatchObject({
      wordsUsed: own.reduce((sum, m) => sum + m.words, 0),
      inputTokens: 3000,
      outputTokens: 450,
      reasoningTokens: 150,
      noReplies: 0,
    })
    expect(claude.stats.costUsd).toBeCloseTo(
      own.reduce((sum, m) => sum + m.costUsd, 0),
      6,
    )
  })

  it('gives every message in turn order, without the prompts', async () => {
    // Arrange
    db = await connect()
    const id = await publishedDebate(db)

    // Act
    const view = (await getDebate(db, id))!

    // Assert
    expect(view.messages.map((m) => m.turn)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ])
    const closing = view.messages.at(-1)!
    expect(closing).toMatchObject({
      round: 3,
      kind: 'closing',
      wasShortened: false,
      finishReason: 'stop',
    })
    expect(closing.verdict).toMatch(/has decided\.$/)
    expect(closing.modelId).toBe(MODEL_SETS.flagship.bots[closing.bot].modelId)
    expect(Object.keys(closing)).not.toContain('promptText')
    expect(JSON.stringify(view)).not.toContain('You are Claude.')
  })

  it('counts a missed turn in the stats and shows it as no_reply', async () => {
    // Arrange
    db = await connect()
    const id = await publishedDebate(db, ['grok'])

    // Act
    const view = (await getDebate(db, id))!

    // Assert
    const grok = view.participants.find((p) => p.bot === 'grok')!
    expect(grok.stats.noReplies).toBe(1)
    const missed = view.messages.find((m) => m.kind === 'no_reply')!
    expect(missed).toMatchObject({ bot: 'grok', round: 2, words: 0 })
  })

  it('never gives a draft unless drafts are asked for', async () => {
    // Arrange
    db = await connect()
    const id = await addDebateIn(db, 'dev', 'running')
    await playFakeDebate(db, id)

    // Act
    const views = [await getDebate(db, id), await getDebate(db, id, true)]

    // Assert
    expect(views[0]).toBeNull()
    expect(views[1]?.debate).toMatchObject({
      id,
      status: 'draft',
      setName: 'dev',
    })
  })

  it('never gives a running or missing debate, even with drafts asked for', async () => {
    // Arrange
    db = await connect()
    const running = await addDebateIn(db, 'flagship', 'running')

    // Act
    const views = [
      await getDebate(db, running, true),
      await getDebate(db, 999, true),
    ]

    // Assert
    expect(views).toEqual([null, null])
  })

  it('gives our summary of what they argued about, or an empty list without one', async () => {
    // Arrange
    db = await connect()
    const withSummary = await publishedDebate(db)
    const without = await publishedDebate(db)
    const highlights = {
      [withSummary]: [{ title: 'A question', text: 'Who said what.' }],
    }

    // Act
    const views = [
      await getDebate(db, withSummary, false, highlights),
      await getDebate(db, without, false, highlights),
    ]

    // Assert
    expect(views.map((view) => view!.highlights)).toEqual([
      [{ title: 'A question', text: 'Who said what.' }],
      [],
    ])
  })
})
