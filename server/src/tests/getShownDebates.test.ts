import { afterEach, describe, it, expect } from 'vitest'
import type { Knex } from 'knex'
import { getShownDebates } from '../db/getShownDebates'
import { addDebateIn } from './fakeDebate'
import { TEST_DATABASES } from './testDatabases'

// Sets when a debate was published, or when it finished for a draft.
async function dated(db: Knex, id: number, column: string, iso: string) {
  await db('debates')
    .where({ id })
    .update({ [column]: new Date(iso) })
}

// The ids of the debates shown, in order.
async function shownIds(db: Knex, showDrafts = false) {
  return (await getShownDebates(db, showDrafts)).map((d) => d.debateId)
}

describe.each(TEST_DATABASES)('getShownDebates on $name', ({ connect }) => {
  let db: Knex

  afterEach(async () => {
    await db.destroy()
  })

  it('shows each vault with a published debate, with its details, in vault order', async () => {
    // Arrange
    db = await connect()
    const vault95 = await addDebateIn(db, 'flagship', 'published', false, 95)
    const vault11 = await addDebateIn(db, 'flagship', 'published', false, 11)
    await addDebateIn(db, 'flagship', 'draft', false, 81)

    // Act
    const shown = await getShownDebates(db)

    // Assert
    expect(shown.map((d) => d.debateId)).toEqual([vault11, vault95])
    expect(shown[0]).toEqual({
      debateId: vault11,
      featured: false,
      vault: {
        kind: 'vault',
        number: 11,
        slug: 'vault-11',
        title: expect.any(String),
        teaser: expect.any(String),
      },
    })
  })

  it('lists the experiments after the vaults, apart from vaults of the same number', async () => {
    // Arrange
    db = await connect()
    const experiment1 = await addDebateIn(
      db,
      'flagship',
      'published',
      false,
      1,
      'experiment',
    )
    const vault95 = await addDebateIn(db, 'flagship', 'published', false, 95)

    // Act
    const shown = await getShownDebates(db)

    // Assert
    expect(shown.map((d) => d.debateId)).toEqual([vault95, experiment1])
    expect(shown[1].vault).toMatchObject({
      kind: 'experiment',
      slug: 'experiment-1',
    })
  })

  it('lists the questions last, after the vaults and experiments', async () => {
    // Arrange
    db = await connect()
    const question1 = await addDebateIn(
      db,
      'flagship',
      'published',
      false,
      1,
      'question',
    )
    const experiment1 = await addDebateIn(
      db,
      'flagship',
      'published',
      false,
      1,
      'experiment',
    )
    const vault11 = await addDebateIn(db, 'flagship', 'published', false, 11)

    // Act
    const shown = await getShownDebates(db)

    // Assert
    expect(shown.map((d) => d.debateId)).toEqual([
      vault11,
      experiment1,
      question1,
    ])
    expect(shown[2].vault).toMatchObject({
      kind: 'question',
      slug: 'question-1',
      title: 'The meaning of life',
    })
  })

  it("shows a vault's newest published debate", async () => {
    // Arrange
    db = await connect()
    const older = await addDebateIn(db, 'flagship', 'published')
    const newer = await addDebateIn(db, 'flagship', 'published')
    await dated(db, older, 'published_at', '2026-12-20T00:00:00Z')
    await dated(db, newer, 'published_at', '2026-12-21T00:00:00Z')

    // Act
    const ids = await shownIds(db)

    // Assert
    expect(ids).toEqual([newer])
  })

  it("shows a vault's featured debate even when a newer one is published", async () => {
    // Arrange
    db = await connect()
    const featured = await addDebateIn(db, 'flagship', 'published', true)
    const newer = await addDebateIn(db, 'flagship', 'published')
    await dated(db, featured, 'published_at', '2026-12-20T00:00:00Z')
    await dated(db, newer, 'published_at', '2026-12-21T00:00:00Z')

    // Act
    const shown = await getShownDebates(db)

    // Assert
    expect(shown).toHaveLength(1)
    expect(shown[0]).toMatchObject({ debateId: featured, featured: true })
  })

  it('never shows a draft or a running debate unless drafts are asked for', async () => {
    // Arrange
    db = await connect()
    await addDebateIn(db, 'flagship', 'draft')
    await addDebateIn(db, 'dev', 'draft', false, 81)
    await addDebateIn(db, 'flagship', 'running', false, 95)

    // Act
    const ids = await shownIds(db)

    // Assert
    expect(ids).toEqual([])
  })

  it('shows drafts, dev ones too, with SHOW_DRAFTS, but never a running debate', async () => {
    // Arrange
    db = await connect()
    const published = await addDebateIn(db, 'flagship', 'published')
    const newerDraft = await addDebateIn(db, 'flagship', 'draft')
    const devDraft = await addDebateIn(db, 'dev', 'draft', false, 81)
    await addDebateIn(db, 'flagship', 'running', false, 95)
    await dated(db, published, 'published_at', '2026-12-20T00:00:00Z')
    await dated(db, newerDraft, 'finished_at', '2026-12-21T00:00:00Z')
    await dated(db, devDraft, 'finished_at', '2026-12-19T00:00:00Z')

    // Act
    const ids = await shownIds(db, true)

    // Assert
    expect(ids).toEqual([newerDraft, devDraft])
  })
})
