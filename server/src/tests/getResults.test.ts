import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { getResults } from '../db/getResults'
import { migrate } from '../db/migrate'
import { publishDebate } from '../db/publishDebate'
import { seedVaults } from '../db/seeds/seedVaults'
import { addDebateIn, playFakeDebate } from './fakeDebate'
import { TEST_DATABASES } from './testDatabases'

// Adds a flagship debate on a vault, plays it with fake bots and publishes it.
async function publishedDebate(
  db: Knex,
  vaultNumber: number,
  verdicts: Parameters<typeof playFakeDebate>[2] = {},
) {
  const id = await addDebateIn(db, 'flagship', 'running', false, vaultNumber)
  await playFakeDebate(db, id, verdicts)
  await publishDebate(db, id)
  return id
}

describe.each(TEST_DATABASES)('getResults on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it("gives one slide per vault with every bot's verdict in bot order", async () => {
    // Arrange
    db = await connect()
    const id = await publishedDebate(db, 11, { gpt: 'It is unjustifiable.' })

    // Act
    const slides = await getResults(db, false, {})

    // Assert
    expect(slides).toEqual([
      {
        debateId: id,
        featured: false,
        vault: {
          kind: 'vault',
          number: 11,
          slug: 'vault-11',
          title: expect.any(String),
        },
        verdicts: [
          { bot: 'claude', verdict: 'Claude has decided.' },
          { bot: 'gpt', verdict: 'It is unjustifiable.' },
          { bot: 'gemini', verdict: 'Gemini has decided.' },
          { bot: 'grok', verdict: 'Grok has decided.' },
        ],
        highlights: [],
      },
    ])
  })

  it("gives each slide its debate's summary of what they argued about", async () => {
    // Arrange
    db = await connect()
    const id = await publishedDebate(db, 11)
    const point = { title: 'Is it fair?', text: 'Claude and GPT disagreed.' }

    // Act
    const slides = await getResults(db, false, { [id]: [point] })

    // Assert
    expect(slides[0].highlights).toEqual([point])
  })

  it('gives null for a bot that left out its verdict', async () => {
    // Arrange
    db = await connect()
    await publishedDebate(db, 11, { grok: null })

    // Act
    const [slide] = await getResults(db)

    // Assert
    expect(slide.verdicts.find((v) => v.bot === 'grok')).toEqual({
      bot: 'grok',
      verdict: null,
    })
  })

  it('puts the featured slide first, then the rest in vault order', async () => {
    // Arrange
    db = await connect()
    const vault11 = await publishedDebate(db, 11)
    const vault81 = await publishedDebate(db, 81)
    const vault95 = await publishedDebate(db, 95)
    await db('debates').where({ id: vault81 }).update({ featured: true })

    // Act
    const slides = await getResults(db)

    // Assert
    expect(slides.map((s) => s.debateId)).toEqual([vault81, vault11, vault95])
    expect(slides.map((s) => s.featured)).toEqual([true, false, false])
  })

  it('gives an empty list when nothing is published', async () => {
    // Arrange
    db = await connect()
    await migrate(db)
    await seedVaults(db)

    // Act
    const slides = await getResults(db)

    // Assert
    expect(slides).toEqual([])
  })
})
