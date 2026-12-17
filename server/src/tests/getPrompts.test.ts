import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { getPrompts } from '../db/getPrompts'
import { publishDebate } from '../db/publishDebate'
import { addDebateIn, playFakeDebate } from './fakeDebate'
import { TEST_DATABASES } from './testDatabases'

describe.each(TEST_DATABASES)('getPrompts on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('gives the rules and every turn’s full prompt, in turn order', async () => {
    // Arrange
    db = await connect()
    const id = await addDebateIn(db, 'flagship', 'running')
    await playFakeDebate(db, id)
    await publishDebate(db, id)

    // Act
    const prompts = (await getPrompts(db, id))!

    // Assert
    expect(prompts.systemPrompt).toBe('The rules.')
    expect(prompts.turns.map((t) => t.turn)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ])
    for (const turn of prompts.turns) {
      expect(turn.promptText.startsWith(`You are `)).toBe(true)
      expect(turn.promptText).toContain(`Round ${turn.round}, `)
    }
  })

  it('never gives a draft unless drafts are asked for', async () => {
    // Arrange
    db = await connect()
    const id = await addDebateIn(db, 'dev', 'running')
    await playFakeDebate(db, id)

    // Act
    const results = [await getPrompts(db, id), await getPrompts(db, id, true)]

    // Assert
    expect(results[0]).toBeNull()
    expect(results[1]?.turns).toHaveLength(12)
  })

  it('never gives a running or missing debate', async () => {
    // Arrange
    db = await connect()
    const running = await addDebateIn(db, 'flagship', 'running')

    // Act
    const results = [
      await getPrompts(db, running, true),
      await getPrompts(db, 999, true),
    ]

    // Assert
    expect(results).toEqual([null, null])
  })
})
